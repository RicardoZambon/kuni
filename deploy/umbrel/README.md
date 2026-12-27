# Kuni on Umbrel

These files are a template. No image is published, and nobody has installed them on an Umbrel yet.

1. Build the image for both processors and push it to your own registry:
   `docker buildx build --platform linux/amd64,linux/arm64 -t REGISTRY/kuni:0.2.0 --push .`
2. Copy the `kuni` folder into your community store. Rename it to `STORE-kuni`, where `STORE` is the id of the store.
3. Replace `STORE`, `REGISTRY` and `DIGEST` in both files. `docker buildx imagetools inspect` shows the digest.
4. Replace the `example.com` addresses in the manifest.
5. Install the app. Umbrel shows its password. Open `http://umbrel.local:8642/#/enter/PASSWORD` to become the host.

Umbrel keeps the world in the data folder of the app, so its backups include the world.
