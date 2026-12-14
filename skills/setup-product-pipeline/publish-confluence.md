# Publish: wiki page on Confluence

How `/publish` keeps one Confluence page per feature in step with the generated spec. The file `features/<band>/<ID>/<ID>-spec.md` stays the home; the page is a copy. Fill every `<…>` during setup; delete what does not apply.

## Where pages live

- Site: `<https://your-site.atlassian.net/wiki, or the Confluence Server / Data Center address>`
- Space key: `<SPACE>`
- Parent page of all spec pages: `<title>` (id `<page id>`)
- Page title: `Spec <ID>: <feature title>`
- The page's id or address is the `Wiki page:` line of the feature's map

## Access

- Through, first that is available:
  - The Atlassian MCP server of `.mcp.json`: tools named `confluence_*` (e.g. `confluence_get_page`, `confluence_create_page`, `confluence_update_page`)
  - The REST API with `curl`: base `<site>/rest/api`; credentials from the environment (loaded by `scripts/start.sh`, names in `.env.example`), never written into this folder:
    - Cloud: `ATLASSIAN_USERNAME` (account email) + `ATLASSIAN_TOKEN`, basic auth; site in `CONFLUENCE_URL`
    - Server / Data Center: `CONFLUENCE_PERSONAL_TOKEN`, bearer auth
- Check that access works: read the parent page (`confluence_get_page`, or `GET /rest/api/content/<page id>`); it must return the page

## Operations

- **Create a page**: in space `<SPACE>`, under the parent page (`confluence_create_page` with the parent id, or `POST /rest/api/content` with `ancestors: [{ id: <page id> }]`)
- **Read a page's body**: `confluence_get_page`, or `GET /rest/api/content/<id>?expand=body.storage,version`; needed for the old → new summary
- **Replace a page's body**: the whole body, never a partial edit (`confluence_update_page`, or `PUT /rest/api/content/<id>` with `version.number` = current + 1)
- **Format**: the MCP server converts markdown; over REST convert to storage format (XHTML) first. Mermaid is not rendered without a diagram app: keep each diagram as a code block `<or: the diagram macro your space has>`
- **Read a page's comments** (used by `/collect`, read-only): footer comments (`confluence_get_comments`, or `GET /rest/api/content/<id>/child/comment?expand=body.storage,history`) and inline comments with the passage each is anchored to (`confluence_get_inline_comments`, or `GET /wiki/api/v2/pages/<id>/inline-comments` on Cloud); each with author and date; replies grouped under their root comment

## Changelog

`<one of: a child page "Changelog <ID>" replaced with the feature's CHANGELOG.md (recommended) · a section at the end of the page · not published>`

## Not here

Comments on the page are read by `/collect`, never by `/publish`.
