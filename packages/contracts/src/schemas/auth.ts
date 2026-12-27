import * as Schema from "effect/Schema";
import { isGoogleSignInUrl } from "../operations.ts";

export const AdminUserSchema = Schema.Struct({
  id: Schema.String,
  email: Schema.String,
  name: Schema.String,
  avatarUrl: Schema.NullOr(Schema.String),
});
export type AdminUser = typeof AdminUserSchema.Type;

export const CurrentAdminResponseSchema = Schema.Struct({ user: AdminUserSchema });

export const SignInResponseSchema = Schema.Struct({
  url: Schema.String.check(
    Schema.makeFilter((value) => isGoogleSignInUrl(value), {
      message: "url must be a Google sign-in address.",
    }),
  ),
  redirect: Schema.optionalKey(Schema.Boolean),
});

export const LogoutResponseSchema = Schema.Struct({
  ok: Schema.Literal(true),
  logoutUrl: Schema.String,
});
