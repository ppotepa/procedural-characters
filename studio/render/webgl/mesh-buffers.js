export function meshBuffers(gl) {
  const parts=["bust","head","features","hair","extras"].map(()=>{
    const vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
    for(let i=0;i<3;i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,i===2?1:3,gl.FLOAT,false,28,i*12);
    }
    return {vao,vb,ib,count:0,bytes:0};
  });
  function upload(index,mesh) {
    const part=parts[index];
    if(index===1) part.grid=mesh.skinGrid;
    gl.bindVertexArray(part.vao);
    if(index===3) {
      part.weights??=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,part.weights);
      gl.bufferData(gl.ARRAY_BUFFER,mesh.flexibility,gl.STATIC_DRAW);
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3,1,gl.FLOAT,false,0,0);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,part.vb);
    gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.DYNAMIC_DRAW);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.DYNAMIC_DRAW);
    part.count=mesh.indices.length;
    part.bytes=mesh.vertices.byteLength+mesh.indices.byteLength+
      (index===3 ? mesh.flexibility.byteLength : 0);
  }
  return {
    parts,
    upload,
    byteLength:()=>parts.reduce((bytes,part)=>bytes+part.bytes,0),
    dispose() {
      for(const part of parts) {
        gl.deleteVertexArray(part.vao);
        gl.deleteBuffer(part.vb);
        gl.deleteBuffer(part.ib);
        if(part.weights) gl.deleteBuffer(part.weights);
        part.bytes=0;
      }
    },
  };
}
