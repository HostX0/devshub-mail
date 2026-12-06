# DevsHub Mail installation standard

All new DevsHub Mail installations use the Gmail-style Mountain View interface on desktop and mobile. Customer customisation changes the brand, logo, colours, domain and organisation details; it must not select the retired default shell.

The legacy interface is not an available user or administrator option. Device hydration, imported settings, server settings sync, organisation policy and the initial loading shell all keep Mountain View. Legacy values are accepted only for migration compatibility and are normalised without deleting mailbox data or other preferences.

Outlook/Hotmail and Yahoo styles are not implemented or advertised as available choices. Add them only as complete, tested alternative interfaces. Do not reintroduce the retired shell under a new label.

Existing installations can immediately adopt this layout through policy defaults.interfaceLayout = mountain-view and restrictions.interfaceLayout = {locked: true, value: mountain-view}. The application defaults enforce the same behaviour on future installations.
