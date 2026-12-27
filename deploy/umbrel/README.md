# Kuni on Umbrel

The folder `zambon-kuni` is the entry for the community store [umbrel-store](https://github.com/RicardoZambon/umbrel-store). The store shows the icon and the gallery from this folder, on the branch `main`.

**Install:** add the store to Umbrel and install Kuni. Open the app and enter its password, which Umbrel shows. This opens the page of the host.

**Data:** the world is in the data folder of the app, so the backups of Umbrel include it.

## Release a new version

1. Change the version: `npm version X.Y.Z --no-git-tag-version`, then `npm run build`. Commit and push.
2. Push the tag `vX.Y.Z`. The release workflow tests the project, checks the image on amd64 and arm64, and publishes it.
3. Copy the version and the digest from the summary of the run into `docker-compose.yml`, and the version into `umbrel-app.yml`. Write the release notes there too.
4. Copy the folder into the store.
