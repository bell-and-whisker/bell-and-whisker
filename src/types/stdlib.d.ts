declare module "@stdlib/math-base-special-betainc" {
  function betainc(
    x: number,
    a: number,
    b: number,
    regularized: boolean,
    upper: boolean,
  ): number;
  export default betainc;
}

declare module "@stdlib/math-base-special-gammainc" {
  function gammainc(
    x: number,
    a: number,
    regularized: boolean,
    upper: boolean,
  ): number;
  export default gammainc;
}

declare module "@stdlib/math-base-special-erf" {
  function erf(x: number): number;
  export default erf;
}

declare module "@stdlib/math-base-special-erfc" {
  function erfc(x: number): number;
  export default erfc;
}

declare module "@stdlib/math-base-special-gammaln" {
  function gammaln(x: number): number;
  export default gammaln;
}

declare module "@stdlib/math-base-special-gamma" {
  function gamma(x: number): number;
  export default gamma;
}
