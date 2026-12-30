fetch('http://localhost:3000/api/refine', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    imageBase64OrUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==",
    editInstruction: "make it blue",
    config: { aspectRatio: "1:1", resolution: "1K" }
  })
}).then(async res => {
  console.log("Status:", res.status);
  const text = await res.text();
  console.log("Response starts with:", text.substring(0, 150));
}).catch(console.error);
