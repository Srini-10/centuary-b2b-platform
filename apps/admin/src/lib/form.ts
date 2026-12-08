'use client';

import { useRef, useState } from 'react';
import type { z } from 'zod';
import { ApiError } from './api-client';

export type FormErrors = Record<string, string>;

// Validates with the same contract the API uses, so the form and the server speak with one set of messages; `toInput` turns typed text into the API's shape first.
export function useForm<T extends object, I = T>(initial: T, schema?: z.ZodType, toInput?: (values: T) => I) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);
  // `busy` disables the button only from the next render, so a quick second press would send the form twice.
  const submitting = useRef(false);

  const set = <K extends keyof T>(key: K, value: T[K]) => setValues((current) => ({ ...current, [key]: value }));

  const submit = async (save: (input: I) => Promise<unknown>) => {
    if (submitting.current) return;
    const input = toInput ? toInput(values) : (values as unknown as I);
    if (schema) {
      const parsed = schema.safeParse(input);
      if (!parsed.success) {
        setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.map(String).join('.'), issue.message]).reverse()));
        return;
      }
    }
    submitting.current = true;
    setBusy(true);
    setErrors({});
    try {
      await save(input);
    } catch (error_) {
      setErrors(error_ instanceof ApiError ? { ...error_.fieldErrors, form: error_.message } : { form: 'Could not reach the server.' });
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return { values, set, setValues, errors, setErrors, busy, submit };
}
