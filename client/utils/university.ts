/** "Facultad de Química (fq.edu.uy)" -> "Facultad de Química" */
export const shortUniversity = (name: string) =>
  name.replace(/\s*\([^)]*\)$/, "");
