import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("motos/:slug", "routes/moto.tsx"),
  route("admin/login", "routes/admin.login.tsx"),
  route("admin/nova-senha", "routes/admin.nova-senha.tsx"),
  route("admin", "routes/admin.tsx", [
    index("routes/admin._index.tsx"),
    // "/admin/motos/nova" cadastra; "/admin/motos/<id>" edita
    route("motos/:id", "routes/admin.moto.tsx"),
  ]),
] satisfies RouteConfig;
