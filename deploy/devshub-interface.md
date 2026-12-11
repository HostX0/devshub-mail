# DevsHub Mail installation standard

All new DevsHub Mail installations use the Gmail-style Mountain View interface on desktop and mobile. Customer customisation changes the brand, logo, colours, domain and organisation details; it must not select the retired default shell.

Resolve the latest approved `HostX0/devshub-mail` `main` revision from GitHub before installing. Build that exact revision, record it in the image and source offer, and verify the signed-in interface with existing saved preferences. Archived customer images, previous workspace snapshots and the legacy company branch are not installation sources. After verification, remove obsolete application images, releases and source archives while preserving mailboxes, messages, contacts, signatures, credentials and customer branding.

On phones, the Gmail iOS reference guides the mail journeys: inset search with the account avatar, a folder label below it, sender avatars and compact message previews, a pill-shaped Compose button, a single search toolbar, and message actions in a bottom sheet. The composer keeps Close at the start and attachment and Send actions at the end, followed by recipients, sender, subject and body. Existing settings, authentication and organisation controls remain DevsHub controls. Preserve dark mode, right-to-left layout, keyboard navigation, accessible labels and every supported mail action.

The legacy interface is not an available user or administrator option. Device hydration, imported settings, server settings sync, organisation policy and the initial loading shell all keep Mountain View. Legacy values are accepted only for migration compatibility and are normalised without deleting mailbox data or other preferences.

Outlook/Hotmail and Yahoo styles are not implemented or advertised as available choices. Add them only as complete, tested alternative interfaces. Do not reintroduce the retired shell under a new label.

Existing installations can immediately adopt this layout through policy defaults.interfaceLayout = mountain-view and restrictions.interfaceLayout = {locked: true, value: mountain-view}. The application defaults enforce the same behaviour on future installations.
