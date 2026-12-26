# Learning λόγος website

This folder is the whole website for learningthelogos.com. Open `index.html` in a browser to look at it on your own computer.

## Changing it

The page text lives in `tool/build_website.py`. Edit it, then run:

```
python tool/build_website.py
```

The settings at the top of that file control things that are not ready yet:

| Setting | What it does |
|---|---|
| `CONTACT_EMAIL` | Shows the contact address on Support, Privacy and in the footer |
| `DONATE_URL` | Turns on the "Give now" button (for example a PayPal donate link) |
| `PLAY_LIVE` | Set to `True` once the app is published; the button then links to Google Play |
| `WINDOWS_URL` | Shows a "Download for Windows" button |

Looks (colours, sizes) are in `style.css`. Fonts are Gentium Plus (SIL Open Font License, see `fonts/OFL.txt`).

## Putting it online (GitHub Pages, free)

1. On github.com, click **New repository**. Name it `learningthelogos-site`, make it **Public**, and create it.
2. On the new repository's page, click **uploading an existing file**. Drag in everything *inside* this `website` folder (not the folder itself), including the `articles`, `files`, `fonts` and `images` folders. Click **Commit changes**.
3. Go to **Settings > Pages**. Under "Build and deployment", choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and **Save**.
4. In the same Pages screen, type `learningthelogos.com` under **Custom domain** and **Save**.

## Pointing learningthelogos.com at it

Do this where the domain is managed. If you bought it through Wix, that is Wix > **Domains** > your domain > **Manage DNS records**.

- Replace the **A** records for the root (`@` or blank host) with these four:
  `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
- Set a **CNAME** record for `www` pointing to `YOUR-GITHUB-USERNAME.github.io`

Wix may ask you to disconnect the domain from your Wix site first; that is expected. DNS changes can take a few hours. When GitHub shows the domain as working, tick **Enforce HTTPS** in Settings > Pages.

## Updating the live site

After running the build again, upload the changed files to the same repository (Add file > Upload files). GitHub Pages republishes within a minute or two.
