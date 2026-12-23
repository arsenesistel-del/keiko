/** La 3D est-elle possible ici ? Sinon la leçon garde sa rafale. Un oui est retenu ; un non se revérifie (contexte refusé un instant). */
let possible = false;
export function webgl(): boolean {
  if (possible) return true;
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
