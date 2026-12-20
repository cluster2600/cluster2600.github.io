# Maxime Grenu

Personal professional profile published at https://cluster2600.github.io.

## Publishing both sites

Publish edits to `cluster2600/cluster2600.github.io` on `main`. GitHub Pages builds
the primary site. [Sync portfolio mirror](.github/workflows/sync-portfolio.yml)
waits for a successful Pages deployment of that commit before it asks
`maximedegrenus/maximedegrenus.github.io` to run
[Publish synchronized site](https://github.com/maximedegrenus/maximedegrenus.github.io/actions/workflows/publish-mirror.yml).
The receiver reads the latest successful primary deployment, adapts the
Open Graph URLs and publishes the site. The sender checks the mirror's
[public revision](https://maximedegrenus.github.io/source-revision.txt) against
the primary commit. Neither workflow requires a schedule or inactivity commits.

For a retry, run **Sync portfolio mirror** on `main` after the primary deployment
succeeds. If dispatch is denied, check that the mirror workflow is enabled
and that the configured automation identity still has Actions write access
on the mirror. Edit site content only in the primary repository.
