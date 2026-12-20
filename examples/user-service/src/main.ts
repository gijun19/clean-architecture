import { createApp } from "./app.ts";

const port = Number(process.env.PORT ?? 3000);

const app = createApp({
  sendWelcomeEmail: (email) => {
    console.log(`Welcome email queued for ${email}`);
  },
  audit: (entry) => {
    console.log(`audit: ${entry}`);
  },
});

app.listen(port, () => {
  console.log(`user-service listening on http://localhost:${port}`);
});
