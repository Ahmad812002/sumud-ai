/** Ring colour for a fit score, following the scorer's rubric bands (70+ = minor gaps or better). */
export function scoreTone(score) {
  if (score >= 70) return 'green'
  if (score >= 50) return 'ink'
  return 'red'
}
