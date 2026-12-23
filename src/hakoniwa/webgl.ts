/** La 3D est-elle possible ici ? Sinon la leçon garde sa rafale. Vérifié une seule fois. */
let possible: boolean | undefined;
export function webgl(): boolean {
  if (possible !== undefined) return possible;
  try {
    const c = document.createElement('canvas');
    const g = c.getContext('webgl2');
    possible = !!g;
    // Le navigateur ne garde que quelques contextes : on rend celui-ci tout de suite.
    g?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    possible = false;
  }
  return possible;
}
