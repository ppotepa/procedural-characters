// Sample a short damped impulse response in milliseconds. Using pose deltas
// keeps a held angle still, including when seeking directly to a timestamp.
export const delays=[0,80,170,270,390,540];
export const gain=[1,.72,.16,-.19,-.065];
export const settle=delays.at(-1);
export function hairSwing(at,[yaw,pitch]=[0,0]) {
  let prev=at(0);
  for(let i=0;i<gain.length;i++) {
    const next=at(delays[i+1]);
    yaw+=(next[0]-prev[0])*gain[i];
    pitch+=(next[1]-prev[1])*gain[i];
    prev=next;
  }
  return [.081*Math.tanh(yaw*.19),.047*Math.tanh(pitch*.25)];
}

// Automatic samples already contain the weighted head pose. Manual camera
// movement keeps its own response even when the automatic channel is muted.
export function poseHairSwing(at,{weight=1,turn,impulse}={}) {
  if (!weight && !turn && !impulse?.some(Boolean)) return [0,0];
  const yaw=ago=>turn?.(ago)??0;
  const manual=()=>hairSwing(ago=>[yaw(ago),0],impulse);
  if (!weight) return manual();
  const combined=hairSwing(ago=>{
    const pose=at(ago);
    return [yaw(ago)+pose.followYaw,pose.followPitch+(pose.nod??0)*.32];
  },impulse);
  if (weight===1) return combined;
  if (!turn && !impulse?.some(Boolean)) return combined.map(value=>value*weight);
  return manual().map((value,index)=>value+(combined[index]-value)*weight);
}
