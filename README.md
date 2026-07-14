# Victoria Hotels & Resorts Homepage — Production V12

## Deploy
Upload the contents of this folder to the English homepage document root. The page uses only local visual assets, except Google Fonts and outbound links to the official Victoria website and D-EDGE / Book Secure booking engine.

## Working integrations
- Property availability redirects to the live Book Secure engine using the official Victoria property codes.
- Victoria Mekong Cruises redirects to its official product page.
- Newsletter and special-journey enquiries work through an email-client fallback by default.

## Optional API endpoints
Edit `assets/js/config.js` and set:
- `newsletterEndpoint` to a HTTPS endpoint accepting JSON `{ email, consent, source }`.
- `enquiryEndpoint` to a HTTPS endpoint accepting the enquiry form JSON.

When an endpoint is configured, update `connect-src` in `.htaccess` to include its origin.

## Before replacing the live homepage
- Confirm the corporate reservation email and telephone shown in the footer.
- Confirm current offer copy and validity dates.
- Add production analytics / consent-management scripts through the site-wide tag manager.
- Merge this page into the existing CMS header, localization and SEO framework if the live site remains WordPress.
- Run final browser QA in the deployment environment.
