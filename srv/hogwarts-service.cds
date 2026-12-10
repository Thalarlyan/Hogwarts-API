using { hogwarts as db } from '../db/schema';

service HogwartsService {

  @readonly
  @cds.persistence.skip
  entity Houses {
    key house : String;
  }

  // Not stored: every read goes through the SAP Integration Suite iFlows
  // (HogwartsCharacters for lists, HogwartsCharacterProfile for one character).
  @readonly
  @cds.persistence.skip
  entity Characters {
    key ID          : String(200);  // character slug, e.g. harry-potter
        name        : String;
        house       : String;
        species     : String;
        gender      : String;
        born        : String;
        bloodStatus : String;
        nationality : String;
        patronus    : String;
        image       : String;
        wiki        : String;
        books       : Association to many CharacterBooks
                        on books.characterID = $self.ID;
  }

  @readonly
  entity CharacterBooks as projection on db.CharacterBooks;
}
