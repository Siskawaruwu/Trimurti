import { Elysia, t } from "elysia";

const app = new Elysia()
  .post(
    "/items/save",
    ({ body }) => {
      console.log("Received body:", body);
      return { receivedPrice: body.price, receivedStock: body.stock };
    },
    {
      body: t.Object({
        id: t.String(),
        code: t.String(),
        name: t.String(),
        unit: t.Optional(t.String()),
        price: t.Optional(t.Number()),
        stock: t.Optional(t.Number()),
      }),
    }
  )
  .listen(3001);

console.log("Test server running on 3001");
