import { app } from "./app";

const port = Number(process.env.PORT || 4000);

console.log(`[Brick-TS] Starting Jadhav Architects CMS API on port ${port}...`);
app.listen(port);
console.log(`[Brick-TS] Server running at http://localhost:${port}`);
console.log(`[Brick-TS] OpenAPI documentation available at http://localhost:${port}/docs`);
