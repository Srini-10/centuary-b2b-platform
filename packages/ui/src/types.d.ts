declare module '*.module.css' {
  const classes: Readonly<Record<string, string>>;
  export default classes;
}

declare module '*.jpg' {
  const image: { src: string; width: number; height: number };
  export default image;
}
