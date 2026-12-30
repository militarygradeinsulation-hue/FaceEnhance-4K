import fs from 'fs';
fetch('http://localhost:3000/api/refine', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    imageBase64OrUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==",
    editInstruction: "make it red",
    config: { aspectRatio: "1:1", resolution: "1K" }
  })
}).then(res => res.json()).then(console.log).catch(console.error);
