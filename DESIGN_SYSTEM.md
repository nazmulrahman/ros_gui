# Workbench design system

Use restrained engineering surfaces drawn from Finder and Xcode. Place navigation in a rail and contextual source list, working documents in tab groups, evidence in the inspector and timestamped output below the document. Preserve platform window controls.

| Element | Default logical size |
| --- | --- |
| Workbench title / toolbar / status | 36 / 34 / 24 px |
| Activity bar | 46 px |
| Sidebar | 220–254 px |
| Inspector | Initially 272 px, draggable divider |
| Dock tabs | 32 px |
| Table rows | 28 px compact, 34 px comfortable |
| Body / table | 13 / 12 px |

The semantic surface, chrome, border, ink, secondary text, accent, selection and detected-state tokens live in apps/desktop/src/style.css. Light and dark share the same geometry. System mode follows the OS appearance event. The restrained violet accent marks the active document and selection. Every state also has a text label. Use Lucide line icons, small radii, thin separators, monospace data and native-style focus rings.

Use short labels on dense controls, 4/8/12/16 px spacing as a starting scale and a single title per document. Keep tables horizontally aligned. Long values truncate in the list and wrap in the inspector. Scale options apply to the full workbench. Beginner mode adds contextual guidance. Advanced mode removes learning shortcuts from the rail and sidebar. The guide remains explicitly available through commands.
