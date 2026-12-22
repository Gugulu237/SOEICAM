# SOEICAM website

First version of the SOEICAM public website, with Yola as its first featured brand.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3010. The site has English and French views, a browsable Yola product range, company and dairy information pages, and direct contact options.

The **Find our Products** page syncs retail outlet locations from the SOEICAM ERP database. See [outlet finder setup](docs/outlet-finder.md) for environment variables, Google Maps configuration, publication rules and validation.

The catalogue is maintained in `src/lib/products.ts`. Add new product assets under `public/brand/products/` and a corresponding entry in that file. Product sizes follow the supplied catalogue naming; confirm packaging units before public launch where a pack image uses a different unit.

## Hostinger deployment

Keep the Hostinger Next.js preset, Node.js 22, npm, build command `npm run build` and output directory `.next`. Leave the entry file on automatic detection.

The build creates `.next/standalone/server.js` and copies `public` and `.next/static` into the standalone package. The server handles enquiries, outlet lookups and Markdown requests. To test the package locally, run `npm run build` followed by `npm start` on port 3010. Set `PORT` and `HOSTNAME` to override the defaults.

Production builds use Webpack so Next.js can fall back to the matching `@next/swc-wasm-nodejs` package on build hosts whose glibc cannot load the native SWC binary. Development still uses the default local bundler.

Commit `package-lock.json` whenever dependency versions change. Do not omit optional dependencies when installing on the build host. If Hostinger restores an old build or compiler cache, clear that cache before redeploying the latest commit.
