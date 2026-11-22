/** Paper/RN refs differ across native and web; keep only the capability we need. */
export function focusableInput(ref: unknown): { focus: () => void } | null {
  if (ref && typeof ref === "object" && "focus" in ref && typeof ref.focus === "function") {
    const focus = ref.focus;
    return { focus: () => focus.call(ref) };
  }
  return null;
}
