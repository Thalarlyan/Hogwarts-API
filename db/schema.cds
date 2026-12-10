namespace hogwarts;

// Cache of the profile iFlow results (character + Gemini book lookup), keyed by character slug.
entity CharacterProfiles {
  key slug           : String(200);
      data           : LargeString;   // character JSON as returned by the iFlow
      booksCheckedAt : Timestamp;     // null = books not determined yet (e.g. Gemini quota error)
      model          : String(100);   // Gemini model version that answered
}

entity CharacterBooks {
  key characterID : String(200);      // character slug
  key bookID      : String(200);      // book slug
      position    : Integer;          // order of the books in the series
      title       : String;
      author      : String;
      releaseDate : String;
      pages       : Integer;
      cover       : String;
      summary     : LargeString;
      wiki        : String;
}
