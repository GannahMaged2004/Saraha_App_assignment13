import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import {
  googleCallbackUrl,
  googleClientId,
  googleClientSecret,
  jwtSecret,
} from "./config.service.js";
import User from "../modules/user/user.model.js";
import { createAuthToken } from "../modules/auth/auth.service.js";

export const isGoogleAuthConfigured =
  Boolean(googleClientId) && Boolean(googleClientSecret);

if (isGoogleAuthConfigured) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: googleClientId,
        clientSecret: googleClientSecret,
        callbackURL: googleCallbackUrl,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value?.toLowerCase();

          if (!email) {
            return done(new Error("Google account does not expose an email"));
          }

          let user = await User.findOne({ email });

          if (!user) {
            user = await User.create({
              email,
              firstName: profile.name?.givenName || "Google",
              lastName: profile.name?.familyName || "User",
              googleId: profile.id,
              isVerified: true,
            });
          } else if (!user.googleId) {
            user.googleId = profile.id;
            user.isVerified = true;
            await user.save();
          }

          return done(null, {
            user,
            token: createAuthToken(user, jwtSecret),
          });
        } catch (error) {
          return done(error);
        }
      }
    )
  );
}

export default passport;
