# Design system

Code: DESIGN

### DESIGN-1 What the design system holds
The design system holds look, components, and voice and tone, as a `DESIGN.md` with tokens in the W3C format. What DESIGN.md has no section for, such as navigation or icons, gets a section of its own. An entry of the design system is one component, one token such as a colour, or one section of `DESIGN.md`.
Reason: standards are better than inventing the wheel anew.
Follows: Standards and best practices before something of our own

### DESIGN-2 Import or entry by entry
A design system comes about by importing one made with Claude, or entry by entry, for example when the PM says "buttons are always light green". It can be part of the product constitution or of the global one; at the import the PM says which, or the AI asks when a global constitution is connected.

### DESIGN-3 The import converts
The PM starts the import in a feature by naming the folder of the export; when the folder is missing or holds no design system made with Claude, the AI says so and changes nothing. A script converts the tokens with their themes and usage notes; look, voice and tone go into `DESIGN.md`; components are taken over with their rules, preview, CSS and fonts; the texts keep their language. From then on the constitution counts, not the export.
Follows: What is done again and again is a script

### DESIGN-4 The instructions for the AI are taken over
The instructions for the AI in an export are taken over, with their paths and names fitted to the constitution, for example "never write a fixed colour value in the code".
Reason: leaving them out would lose some of the design system's effect.

### DESIGN-5 Interaction rules move out
The import moves the interaction rules of an export into the interaction principles, also those inside a component's rules; they do not stay in the design system.
Reason: interaction principles will have more changes than the design system.

### DESIGN-6 No content is lost
A generated file of an export, such as those in `api/`, is left out only when everything in it stands in another file of the export; what stands only there is taken over. After the import the AI lists what it left out, each with why.

### DESIGN-7 Confirming an import
The PM confirms look, components, and voice and tone with one yes. The interaction principles are shown as a list, and the PM can change or drop single ones; contradictions with entries that are already there are shown with both texts. A first import keeps the entries of the design system that were made one by one, and shows both texts where one contradicts it. Nothing is written before the PM's yes.
Follows: Lasting knowledge needs the PM's yes

### DESIGN-8 Importing again
The PM can change the look in Claude and import it again, or change it directly in the constitution. A new import is compared with the last one of the same design system: only what changed in Claude is taken over, and what the PM changed in the constitution stays. Where the same point was changed in both places, the PM is asked, with both versions. What was removed in Claude is removed, and the PM sees it in the list before the yes. In that list the AI says whether it takes the import for the same design system or a different one, and the PM can correct it.
Reason: Claude's previews are better for trying out a new look, and a single colour is quicker to change directly.

### DESIGN-9 A different design system replaces the old one
A different design system replaces the old one entirely. Its interaction rules come as a list again, and the interaction principles that came from the old one are offered for removal.

### DESIGN-10 The build follows the design system
The plan, the build and its review follow the design system for everything the user sees. What the code needs of it, for example CSS, tokens and fonts, the build makes from the constitution as files in the product's code; they are never changed there. When the design system changes, also the global one or by a removal, the check finds that these files are from an older state, and they are made anew in the constitution alignment. When something is missing, such as a component, the build makes it from the existing tokens and names it at the end as a suggestion for the design system. Without a design system the steps do not mention it.
Follows: One source, never a second one kept by hand
