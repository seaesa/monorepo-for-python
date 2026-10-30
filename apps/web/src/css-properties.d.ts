// Lets a component pass a runtime value to its classes through a CSS custom property
// (`style={{ '--dot': color }}` with `bg-(--dot)`), the one inline style the shadcn lint allows.
import 'react';

declare module 'react' {
  interface CSSProperties {
    [property: `--${string}`]: string | number | undefined;
  }
}
