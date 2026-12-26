/*
  October Libra project gallery data.

  Add one object per real project. The page automatically creates the project
  filter buttons/dropdown and groups the matching images under that project.

  Example shape:
  {
    name: "Project name",
    location: "Optional location",
    images: [
      {
        title: "Photo title",
        category: "exterior", // use "exterior" or "interior"
        imageUrl: "assets/gallery/your-image.webp",
        description: "Optional short description"
      }
    ]
  }
*/
window.OCTOBER_LIBRA_PROJECT_GALLERY = [
  {
    name: "Featured Building Project",
    location: "",
    images: [
      {
        title: "Exterior View",
        category: "exterior",
        imageUrl: "assets/gallery/october-libra-exterior.webp",
        description: "Completed exterior view of the building project.",
      },
      {
        title: "Compound View",
        category: "exterior",
        imageUrl: "assets/gallery/october-libra-compound.webp",
        description: "A wider view showing the building and surrounding compound.",
      },
      {
        title: "Interior View",
        category: "interior",
        imageUrl: "assets/gallery/october-libra-interior.webp",
        description: "Interior finishing and completed space.",
      },
    ],
  },
];
