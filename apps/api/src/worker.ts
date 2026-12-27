/** The private API Worker. Only the website reaches it, through a service binding. */
export default {
  fetch(_request: Request): Response {
    return Response.json({ error: "Not found" }, { status: 404 });
  },
};
