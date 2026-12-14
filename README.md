# Directus Editor.js relation block editor

This interface loads Directus Many-to-Any (M2A) relations into Editor.js so you can edit them as blocks. Each relation block points to an item in the M2A junction collection.

## Install

Install the package in your Directus project, then rebuild and restart Directus.

## Configure M2A relation blocks

1. Create a dedicated M2A junction collection for each parent collection. Set its primary key to UUID.
2. Add an M2A field to the parent collection. Select the junction collection and the collections users can relate.
3. Optionally add a sort field to preserve relation order.
4. Add a JSON field and select this interface.
5. In the interface options, select the M2A field and enable Relation Block.
6. Hide the M2A field if users should manage relations through the editor only.

The junction collection's primary key must be UUID. The editor assigns a UUID to each junction row before saving the parent item.
