import { createRouteHandler } from "uploadthing/next";

import { ourFileRouter } from "@/shared/uploads/uploadthing";

export const { GET, POST } = createRouteHandler({
  router: ourFileRouter,
});
