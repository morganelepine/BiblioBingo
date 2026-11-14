// Local server only (`npm run dev`); Vercel serves src/app.ts's default export.
// .env is loaded before importing the app, which validates env on import.
process.loadEnvFile();

const { app } = await import("./app.js");
const port = Number(process.env.PORT ?? 3000);

app.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
});
