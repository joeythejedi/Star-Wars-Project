# Portrait sources

Five unmodified image files were downloaded from the public collection
[agdnicholson/starwars-characters](https://github.com/agdnicholson/starwars-characters),
commit `26652d8d88c6153dcce54ae779b4d21d12f4536b`.
Exact source URLs and SHA-256 hashes are recorded in [sources.json](sources.json).

These depict Anakin Skywalker, Obi-Wan Kenobi, Padmé Amidala, Darth Maul and Count Dooku. They are third-party Star Wars film imagery, not original project art, AI-generated images, or an official asset delivery to this project. Star Wars imagery and characters belong to their respective copyright holders, including Lucasfilm/Disney. The source repository did not establish an open licence for these images; public availability and attribution do not grant reuse permission. No licence to these images is granted by this fan project.

The other four characters retain their original SVG illustrations. All original SVGs are preserved. Portraits are loaded from local files, with no hotlinks or external requests while playing. CSS controls the displayed crop; the downloaded files have not been edited or upscaled.

## Integration review

Browser review confirmed all nine roster portraits loaded, including all five downloaded files; journal portraits had zero load failures; the 390px mobile viewport had no horizontal overflow; and no page errors were reported. The local server now serves JPEG/PNG/WebP files with the appropriate MIME types, plus the linked credits and JSON manifest. JavaScript syntax and whitespace checks passed. Automated test suites were not run.
