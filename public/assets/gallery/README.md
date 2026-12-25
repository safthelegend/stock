## Delivery photo gallery

Photos listed in `lib/data/gallery.ts` appear in the carousel under
"Our Impact" on the home page, in the order they are listed.

To add a photo:

1. Put the image in this folder. Keep it to a few hundred KB, about 1600px on
   the long edge, not a multi-MB phone original.
2. Make the smaller copy the carousel shows, from the main folder of the repo:

   ```sh
   npx sharp-cli -i public/assets/gallery/your-file.jpg -o public/assets/gallery/small/your-file.webp -f webp -q 78 resize 840 1120 --fit outside
   ```

3. Add a line to `GALLERY` in `lib/data/gallery.ts`:

   ```ts
   {
     src: "/assets/gallery/your-file.jpg",
     small: "/assets/gallery/small/your-file.webp",
     caption: "Short caption",
   },
   ```

   The caption is optional but recommended. It is also the photo's alt text.

To remove a photo, delete its line and both files.
