import type { Cart, CartLineInput, CartLineQuantity, Checkout, CheckoutInput, ProformaOfferView } from '@cz/contracts';
import { formatOrderRef, metresFor } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, isNull, type SQL, sql } from 'drizzle-orm';
import { type AuthUser, companiesOf, companyOf, partyOf, readScope } from '../../common/auth/tokens.service.js';
import { AppError } from '../../common/errors/app-error.js';
import { PRODUCT_IMAGES, StorageService } from '../../common/storage/storage.service.js';
import { type Db, type DbOrTx, reads, type Tx } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { cartItems, carts, customerCompanies, customers, orders, products, proformaOffers, users } from '../../database/schema/index.js';

// A cart always starts from full checkout defaults, never a half-filled one.
const DEFAULT_CHECKOUT: Checkout = {
  customerId: null,
  payMode: 'Normal',
  deliveryMode: 'Ready Delivery',
  deliveryDate: null,
  transport: '',
  deliveryPlace: '',
  remarks: '',
};

type Quantity = { qty: number; tan: number | null; cutPiece: number | null; cutLen: number | null };
type Variant = { color: string | null; size: string | null; gsm: number | null };

export const orderRef = (number: number | string | null | undefined, placedAt?: Date | string | null) => (number != null ? formatOrderRef(number, placedAt) : '');
// A request's own number, which it keeps after approval as the record of what was asked for.
export const requestRef = (number: number) => `REQ-${number}`;

// The cart lines a user works with: an agent's in the company they work in, a customer's across every assigned company.
const linesOf = (user: AuthUser): SQL => and(eq(cartItems.userId, user.id), user.kind === 'customer' ? readScope(user, cartItems.companyId) : eq(cartItems.companyId, companyOf(user)))!;

// Tan × cut piece sets the metres; a total-metres line may carry a cut length instead.
function measure(input: Quantity): Quantity {
  if (input.tan === null) return { qty: input.qty, tan: null, cutPiece: null, cutLen: input.cutLen };
  const qty = metresFor(input.tan, input.cutPiece);
  if (!qty)
    throw new AppError('validation_failed', 400, 'Enter both tan and cut piece.', [
      { path: 'cutPiece', message: 'Enter both tan and cut piece' },
    ]);
  return { qty, tan: input.tan, cutPiece: input.cutPiece, cutLen: null };
}

// The same fabric merges into one line only when the cut instruction matches too, so no instruction is lost.
const sameCut = (a: Quantity, b: Quantity) =>
  a.tan === null ? b.tan === null && a.cutLen === b.cutLen : b.tan !== null && a.cutPiece === b.cutPiece;

// Orders no longer ask for colour, size or GSM. A value an older app still sends is kept when the product offers it, and dropped otherwise.
const keep = <T>(options: readonly T[], value: T | null | undefined): T | null => (value != null && options.includes(value) ? value : null);

@Injectable()
export class CartsService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly storage: StorageService,
  ) {}

  get(user: AuthUser): Promise<Cart> {
    return this.read(this.db, user);
  }

  addLine(user: AuthUser, input: CartLineInput): Promise<Cart> {
    return this.db.transaction(async (tx) => {
      await this.ensure(tx, user.id);
      const product = await this.orderable(tx, input.productId, user);
      const variant: Variant = {
        color: keep(product.colors, input.color),
        size: keep(product.sizes, input.size),
        gsm: keep(product.gsm, input.gsm),
      };
      const quantity = measure(input);
      const lines = await tx.select().from(cartItems).where(linesOf(user)).for('update');
      const same = lines.find(
        (l) =>
          l.productId === product.id &&
          l.color === variant.color &&
          l.size === variant.size &&
          l.gsm === variant.gsm &&
          sameCut(l, quantity),
      );
      if (same) {
        const tan = same.tan === null ? null : same.tan + quantity.tan!;
        await tx
          .update(cartItems)
          .set({ qty: same.qty + quantity.qty, tan })
          .where(eq(cartItems.id, same.id));
      } else {
        await tx.insert(cartItems).values({ userId: user.id, productId: product.id, companyId: product.companyId, ...variant, ...quantity });
      }
      return this.read(tx, user);
    });
  }

  setLine(user: AuthUser, id: string, input: CartLineQuantity): Promise<Cart> {
    return this.db.transaction(async (tx) => {
      await this.line(tx, user, id);
      await tx.update(cartItems).set(measure(input)).where(eq(cartItems.id, id));
      return this.read(tx, user);
    });
  }

  // The stepper sets total metres: 0 removes the line, and a tan × cut line keeps its cut piece as the cut length.
  stepLine(user: AuthUser, id: string, qty: number): Promise<Cart> {
    return this.db.transaction(async (tx) => {
      const line = await this.line(tx, user, id);
      if (qty <= 0) await tx.delete(cartItems).where(eq(cartItems.id, id));
      else if (qty !== line.qty)
        await tx
          .update(cartItems)
          .set({ qty, tan: null, cutPiece: null, cutLen: line.cutLen ?? line.cutPiece })
          .where(eq(cartItems.id, id));
      return this.read(tx, user);
    });
  }

  removeLine(user: AuthUser, id: string): Promise<Cart> {
    return this.db.transaction(async (tx) => {
      await this.line(tx, user, id);
      await tx.delete(cartItems).where(eq(cartItems.id, id));
      return this.read(tx, user);
    });
  }

  setCheckout(user: AuthUser, input: CheckoutInput): Promise<Cart> {
    return this.db.transaction(async (tx) => {
      await this.ensure(tx, user.id);
      const customerId =
        user.role === 'agent' && input.customerId ? await this.ownCustomer(tx, user, input.customerId) : null;
      const scheduled = input.deliveryMode === 'Scheduled Delivery';
      await tx
        .update(carts)
        .set({
          customerId,
          payMode: input.payMode,
          deliveryMode: input.deliveryMode,
          deliveryDate: scheduled ? input.deliveryDate : null,
          transport: input.transport,
          deliveryPlace: input.deliveryPlace,
          remarks: input.remarks,
        })
        .where(eq(carts.userId, user.id));
      return this.read(tx, user);
    });
  }

  // Everything placement needs, locked so a double tap can't place the same cart twice.
  async forPlacement(tx: Tx, user: AuthUser) {
    await this.ensure(tx, user.id);
    const [cart] = await tx.select().from(carts).where(eq(carts.userId, user.id)).for('update');
    const lines = await tx
      .select({
        productId: cartItems.productId,
        companyId: cartItems.companyId,
        color: cartItems.color,
        size: cartItems.size,
        gsm: cartItems.gsm,
        qty: cartItems.qty,
        tan: cartItems.tan,
        cutPiece: cartItems.cutPiece,
        cutLen: cartItems.cutLen,
        price: products.price,
        gstRate: products.gstRate,
        available: sql<boolean>`(${products.active} and ${products.deletedAt} is null)`,
      })
      .from(cartItems)
      .innerJoin(products, eq(products.id, cartItems.productId))
      .where(linesOf(user))
      .orderBy(asc(cartItems.createdAt));
    return { cart: cart!, lines };
  }

  // Placing clears the lines that became orders; an agent's lines for other companies wait for them there.
  async reset(tx: Tx, user: AuthUser, companyIds: readonly string[]) {
    await tx.delete(cartItems).where(and(eq(cartItems.userId, user.id), inArray(cartItems.companyId, [...companyIds])));
    await tx
      .update(carts)
      .set({ ...DEFAULT_CHECKOUT, editingOrderId: null })
      .where(eq(carts.userId, user.id));
  }

  // Withdrawing an order for editing replaces the cart with its lines; an order edited before goes back to the queue.
  async fill(
    tx: Tx,
    userId: string,
    order: {
      id: string;
      companyId: string;
      payMode: Checkout['payMode'];
      deliveryMode: Checkout['deliveryMode'];
      deliveryDate: string | null;
      transport: string;
      deliveryPlace: string;
      remarks: string;
    },
    lines: (Variant & Quantity & { productId: string })[],
  ) {
    await this.ensure(tx, userId);
    const [cart] = await tx
      .select({ editingOrderId: carts.editingOrderId })
      .from(carts)
      .where(eq(carts.userId, userId))
      .for('update');
    if (cart?.editingOrderId && cart.editingOrderId !== order.id)
      await tx.update(orders).set({ withdrawnAt: null }).where(eq(orders.id, cart.editingOrderId));
    await tx.delete(cartItems).where(eq(cartItems.userId, userId));
    if (lines.length) await tx.insert(cartItems).values(lines.map((line) => ({ userId, companyId: order.companyId, ...line })));
    await tx
      .update(carts)
      .set({
        customerId: null,
        payMode: order.payMode,
        deliveryMode: order.deliveryMode,
        deliveryDate: order.deliveryMode === 'Scheduled Delivery' ? order.deliveryDate : null,
        transport: order.transport,
        deliveryPlace: order.deliveryPlace,
        remarks: order.remarks,
        editingOrderId: order.id,
      })
      .where(eq(carts.userId, userId));
  }

  activeOffers(db: DbOrTx, companyIds: readonly string[]): Promise<ProformaOfferView[]> {
    if (!companyIds.length) return Promise.resolve([]);
    return db
      .select({
        id: proformaOffers.id,
        label: proformaOffers.label,
        type: proformaOffers.type,
        minAmount: proformaOffers.minAmount,
        pct: proformaOffers.pct,
      })
      .from(proformaOffers)
      .where(and(inArray(proformaOffers.companyId, [...companyIds]), eq(proformaOffers.active, true), isNull(proformaOffers.deletedAt)))
      .orderBy(asc(proformaOffers.minAmount));
  }

  // An agent orders only for their own active customers in the company they work in.
  async ownCustomer(db: DbOrTx, user: AuthUser, customerId: string) {
    const [row] = await db
      .select({ id: customers.id })
      .from(customers)
      .innerJoin(users, eq(users.id, customers.userId))
      .innerJoin(
        customerCompanies,
        and(eq(customerCompanies.customerId, customers.id), eq(customerCompanies.companyId, companyOf(user)), eq(customerCompanies.agentId, partyOf(user)), isNull(customerCompanies.removedAt)),
      )
      .where(and(eq(customers.id, customerId), eq(users.status, 'active')));
    if (!row)
      throw new AppError('validation_failed', 400, 'Choose which customer this order is for.', [
        { path: 'customerId', message: 'Choose which customer this order is for' },
      ]);
    return row.id;
  }

  private async read(db: DbOrTx, user: AuthUser): Promise<Cart> {
    const [[cart], lines, offers] = await reads(db,
      () => db.select().from(carts).where(eq(carts.userId, user.id)),
      () => db
        .select({
          id: cartItems.id,
          productId: cartItems.productId,
          name: products.name,
          shortNo: products.shortNo,
          unit: products.unit,
          price: products.price,
          gstRate: products.gstRate,
          imagePath: products.imagePath,
          color: cartItems.color,
          size: cartItems.size,
          gsm: cartItems.gsm,
          qty: cartItems.qty,
          tan: cartItems.tan,
          cutPiece: cartItems.cutPiece,
          cutLen: cartItems.cutLen,
        })
        .from(cartItems)
        .innerJoin(products, eq(products.id, cartItems.productId))
        .where(linesOf(user))
        .orderBy(asc(cartItems.createdAt)),
      () => this.activeOffers(db, companiesOf(user)),
    );
    const [[editing], customerId] = await reads(db,
      () => cart?.editingOrderId ? db.select({ id: orders.id, number: orders.number }).from(orders).where(eq(orders.id, cart.editingOrderId)) : [],
      () => cart?.customerId && user.role === 'agent' ? this.ownCustomer(db, user, cart.customerId).catch(() => null) : null,
    );
    return {
      lines: lines.map(({ imagePath, ...line }) => ({
        ...line,
        imageUrl: imagePath ? this.storage.publicUrl(PRODUCT_IMAGES, imagePath) : null,
      })),
      checkout: cart
        ? {
            customerId,
            payMode: cart.payMode,
            deliveryMode: cart.deliveryMode,
            deliveryDate: cart.deliveryDate,
            transport: cart.transport,
            deliveryPlace: cart.deliveryPlace,
            remarks: cart.remarks,
          }
        : DEFAULT_CHECKOUT,
      offers,
      editing: editing ? { id: editing.id, ref: requestRef(editing.number) } : null,
    };
  }

  private async ensure(tx: Tx, userId: string) {
    await tx.insert(carts).values({ userId }).onConflictDoNothing();
  }

  private async line(tx: Tx, user: AuthUser, id: string) {
    const [line] = await tx
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.id, id), linesOf(user)))
      .for('update');
    if (!line) throw new AppError('not_found', 404, 'This line is no longer in your cart.');
    return line;
  }

  // Only a fabric of a company the user may buy from goes in the cart.
  private async orderable(db: DbOrTx, productId: string, user: AuthUser) {
    const [product] = await db
      .select({ id: products.id, companyId: products.companyId, colors: products.colors, sizes: products.sizes, gsm: products.gsm })
      .from(products)
      .where(and(eq(products.id, productId), readScope(user, products.companyId), eq(products.active, true), isNull(products.deletedAt)));
    if (!product) throw new AppError('conflict', 409, 'This fabric is no longer available.');
    return product;
  }
}
