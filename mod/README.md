# clientmod (Fabric)

## First-time setup

This repo intentionally does not commit a `gradlew` wrapper binary. Generate
it once locally (requires a local Gradle install, or open the project
directly in IntelliJ IDEA with the Fabric/Minecraft Development plugin,
which bootstraps Loom without needing the CLI wrapper at all):

```sh
gradle wrapper --gradle-version 8.7
```

After that, use the generated `./gradlew` for everything:

```sh
./gradlew genSources   # pulls readable Yarn-mapped MC sources into your IDE
./gradlew runClient    # launches a dev client with this mod loaded
./gradlew build        # produces build/libs/clientmod-<version>.jar
```

See the root `README.md` for the full Phase 2 design/architecture writeup.

## Assets you still need to add

`TitleScreenMixin` references a texture that isn't included in this
boilerplate — add your own PNG at:

```
src/main/resources/assets/clientmod/textures/gui/custom_title_background.png
```

and drop a mod icon at `src/main/resources/assets/clientmod/icon.png`
(referenced by `fabric.mod.json`).
