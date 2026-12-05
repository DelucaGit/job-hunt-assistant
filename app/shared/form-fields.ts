export function textField(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export function checkboxField(form: FormData, name: string): boolean {
  return form.get(name) === "on";
}
