# PROJECT: LAST SIGNAL — Android Test Game

This is a **separate, lightweight 2D mobile prototype**, not the Unreal Engine game. It is designed to test the core investigation loop on an Android phone.

## Prototype gameplay
- Move RAVANA with the on-screen joystick.
- Toggle the flashlight.
- Hold SPRINT to move faster (uses stamina).
- Investigate the three photographs.
- Avoid the pursuing presence.
- Recover all three photographs to complete the prototype.

## Build an Android APK using GitHub Actions (no laptop required)
1. Create a new GitHub repository, for example `PROJECT-LAST-SIGNAL-ANDROID-TEST`.
2. Upload the **contents** of this folder to the repository root (not the enclosing folder).
3. Open the repository's **Actions** tab.
4. If GitHub asks, enable Actions for the repository.
5. Select **Build Android APK** and choose **Run workflow**. A push to `main` also starts a build.
6. Wait for the workflow to finish successfully.
7. Open the completed workflow run, scroll to **Artifacts**, and download `PROJECT-LAST-SIGNAL-Android-APK`.
8. Extract the artifact ZIP on your Android phone. Install `app-debug.apk`. Android may ask you to allow installation from that source.

The workflow creates a **debug APK**. It is suitable for personal testing; it is not a Play Store release build and is not signed with a production release key.

## Important
- This prototype is a top-down 2D game, not a 3D Unreal build.
- It uses original placeholder graphics drawn at runtime; no external game assets are bundled.
- The enemy is a generic prototype pursuer and is not yet assigned to one of the four canonical threat classes.
- This source package is not itself an APK. GitHub Actions must run successfully to produce the APK.
- No gameplay testing or Android device verification has been performed in this environment.
