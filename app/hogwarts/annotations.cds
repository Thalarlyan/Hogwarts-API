using HogwartsService as service from '../../srv/hogwarts-service';

// ---------- Characters ----------

annotate service.Characters with @(
    // only what the iFlows support: name search, house filter, paging (no sorting)
    Capabilities.SearchRestrictions : { Searchable : true },
    Capabilities.SortRestrictions   : { Sortable : false },
    Capabilities.FilterRestrictions : {
        FilterExpressionRestrictions : [{ Property : house, AllowedExpressions : 'MultiValue' }],
        NonFilterableProperties      : [name, species, gender, born, bloodStatus, nationality, patronus, image, wiki]
    },
    Capabilities.CountRestrictions  : { Countable : true }
);

annotate service.Characters with {
    ID          @title : 'Slug';
    name        @title : 'Name';
    house       @title : 'House';
    species     @title : 'Species';
    gender      @title : 'Gender';
    born        @title : 'Born';
    bloodStatus @title : 'Blood status';
    nationality @title : 'Nationality';
    patronus    @title : 'Patronus';
    image       @title : 'Picture' @UI.IsImageURL;
    wiki        @title : 'Wiki'    @HTML5.LinkTarget : '_blank';
};

annotate service.Characters with {
    @Common.ValueListWithFixedValues : true
    @Common.ValueList : {
        $Type : 'Common.ValueListType',
        CollectionPath : 'Houses',
        Parameters : [
            {
                $Type : 'Common.ValueListParameterInOut',
                LocalDataProperty : house,
                ValueListProperty : 'house',
            },
        ],
    }
    house;
};

annotate service.Characters with @(
    UI.SelectionFields : [ house ],
    UI.HeaderInfo : {
        TypeName       : 'Character',
        TypeNamePlural : 'Characters',
        Title          : { Value : name },
        Description    : { Value : house },
        ImageUrl       : image,
    },
    UI.LineItem : [
        { $Type : 'UI.DataField', Value : image, ![@HTML5.CssDefaults] : { width : '5rem' } },
        { $Type : 'UI.DataField', Value : name },
        { $Type : 'UI.DataField', Value : house },
        { $Type : 'UI.DataField', Value : species },
        { $Type : 'UI.DataField', Value : gender },
        { $Type : 'UI.DataField', Value : born },
    ],
    UI.FieldGroup #Profile : {
        $Type : 'UI.FieldGroupType',
        Data : [
            { $Type : 'UI.DataField', Value : house },
            { $Type : 'UI.DataField', Value : species },
            { $Type : 'UI.DataField', Value : gender },
            { $Type : 'UI.DataField', Value : born },
            { $Type : 'UI.DataField', Value : bloodStatus },
            { $Type : 'UI.DataField', Value : nationality },
            { $Type : 'UI.DataField', Value : patronus },
            { $Type : 'UI.DataFieldWithUrl', Value : wiki, Url : wiki, Label : 'Wiki' },
        ],
    },
    UI.Facets : [
        {
            $Type : 'UI.ReferenceFacet',
            ID : 'Profile',
            Label : 'Profile',
            Target : '@UI.FieldGroup#Profile',
        },
        {
            $Type : 'UI.ReferenceFacet',
            ID : 'CharacterBooks',
            Label : 'Books (determined by Gemini)',
            Target : 'books/@UI.LineItem',
        },
    ],
);

// ---------- Books of a character ----------

annotate service.CharacterBooks with {
    characterID @title : 'Character';
    bookID      @title : 'Book ID';
    position    @title : 'No.';
    title       @title : 'Title';
    author      @title : 'Author';
    releaseDate @title : 'Release date';
    pages       @title : 'Pages';
    cover       @title : 'Cover' @UI.IsImageURL;
    summary     @title : 'Summary' @UI.MultiLineText;
    wiki        @title : 'Wiki';
};

annotate service.CharacterBooks with @(
    UI.HeaderInfo : {
        TypeName       : 'Book',
        TypeNamePlural : 'Books',
        Title          : { Value : title },
        Description    : { Value : author },
        ImageUrl       : cover,
    },
    UI.PresentationVariant : {
        SortOrder      : [{ Property : position }],
        Visualizations : ['@UI.LineItem'],
    },
    UI.LineItem : [
        { $Type : 'UI.DataField', Value : cover, ![@HTML5.CssDefaults] : { width : '5rem' } },
        { $Type : 'UI.DataField', Value : position },
        { $Type : 'UI.DataField', Value : title },
        { $Type : 'UI.DataField', Value : releaseDate },
        { $Type : 'UI.DataField', Value : pages },
        { $Type : 'UI.DataField', Value : author },
    ],
    UI.FieldGroup #Book : {
        $Type : 'UI.FieldGroupType',
        Data : [
            { $Type : 'UI.DataField', Value : position },
            { $Type : 'UI.DataField', Value : releaseDate },
            { $Type : 'UI.DataField', Value : pages },
            { $Type : 'UI.DataField', Value : author },
            { $Type : 'UI.DataFieldWithUrl', Value : wiki, Url : wiki, Label : 'Wiki' },
            { $Type : 'UI.DataField', Value : summary },
        ],
    },
    UI.Facets : [
        {
            $Type : 'UI.ReferenceFacet',
            ID : 'Book',
            Label : 'Book details',
            Target : '@UI.FieldGroup#Book',
        },
    ],
);
