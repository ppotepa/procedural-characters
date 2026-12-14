export const dialogueRelations = Object.freeze([
  Object.freeze({trust:92,close:90,mask:4}),
  Object.freeze({trust:16,close:12,mask:69}),
]);

export function dialogueScene({mood,reaction,mode,language,text}) {
  const phrase=text.trim();
  return {mood,reaction,mode:phrase?mode:"idle",language,
    text:phrase,reactionAt:460,activityAt:850};
}
