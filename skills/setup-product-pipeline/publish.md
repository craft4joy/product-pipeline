# Publish: wiki page

How `/publish` keeps one wiki page per feature in step with the generated spec. The file `features/<band>/<ID>/<ID>-spec.md` stays the home; the page is a copy. Fill every `<…>`; delete what does not apply.

## Where pages live

- Wiki: `<name or address of the wiki>`
- Parent page of all spec pages: `<title or id>`
- Page title: `Spec <ID>: <feature title>`
- The page's id or address is the `Wiki page:` line of the feature's map

## Access

- Through: `<the tool, CLI or API the agent uses>`
- Check that access works: `<one read-only call that proves it>`

## Operations

- **Create a page**: `<how, under the parent page>`
- **Read a page's body**: `<how; needed for the old → new summary>`
- **Replace a page's body**: `<how; the whole body, never a partial edit>`
- **Format**: `<markdown accepted as is, or the conversion to run; how diagrams are shown>`
- **Read a page's comments** (used by `/collect`, read-only): `<how; with author, date and the passage a comment is anchored to>`

## Changelog

`<one of: a child page "Changelog <ID>" replaced with the feature's CHANGELOG.md · a section at the end of the page · not published>`

## Not here

Comments on the page are read by `/collect`, never by `/publish`.
