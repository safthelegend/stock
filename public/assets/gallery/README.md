## Delivery photo gallery

Photos listed in `lib/data/gallery.ts` appear in the carousel under
"Our Impact" on the home page, in the order they are listed.

To add a photo:

1. Put the image in this folder. Keep it to a few hundred KB, about 1600px on
   the long edge, not a multi-MB phone original.
2. Add a line to `GALLERY` in `lib/data/gallery.ts`:

   ```ts
   { src: "/assets/gallery/your-file.jpg", caption: "Short caption" },
   ```

   The caption is optional but recommended. It is also the photo's alt text.

To remove a photo, delete its line and the file.
