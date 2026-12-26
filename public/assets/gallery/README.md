## Delivery photos

`hero.webp` is the photo across the home page's hero. It was made from
`stb2.JPG`. The other photos aren't on a page at the moment.

To change it, from the main folder of the repo:

```sh
npx sharp-cli -i public/assets/gallery/your-file.jpg -o public/assets/gallery/hero.webp -f webp -q 80
```

Then update the photo's `alt`, `width` and `height` in `components/home/HeroPhoto.tsx`. It's
cropped to a wide strip, so pick one that works that way.
