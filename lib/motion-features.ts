/**
 * A module boundary that exists purely so the animation feature bundle can be split out
 * of the critical path. Importing `domAnimation` from the same entry point as
 * `LazyMotion` keeps it in the initial graph; reaching it only through a dynamic import
 * of this file lets the bundler put it in its own chunk.
 */
export { domAnimation } from "motion/react";
