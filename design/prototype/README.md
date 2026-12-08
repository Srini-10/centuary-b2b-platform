# Prototype sources

`index.html` runs these sources directly (no bundling). From this folder:

```sh
python3 -m http.server 5173
```

then open http://localhost:5173 (needs internet for React, Babel, icons and fonts). Sign in with the pre-filled admin login.
`?view=agent`, `?view=customer` and `?theme=modern` open the other apps and theme.

The compiled `../Centuary_B2B_Platform.html` is a separate bundle and does not pick up edits here.
