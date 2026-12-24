/** Quatre cours réels, utilisés par les tests. @type {import('../../js/core/course.js').Course[]} */
export const SAMPLE_COURSES = [
  {
    id: 's1',
    subject: 'boya',
    title: {
      zh: '谈你最喜欢的一家饭店',
      py: 'tán nǐ zuì xǐhuan de yì jiā fàndiàn',
      fr: 'Parlez de votre restaurant préféré',
    },
    sentences: [
      {
        zh: '大家好，今天我想谈谈我最喜欢的一家饭店。',
        py: 'Dàjiā hǎo, jīntiān wǒ xiǎng tántan wǒ zuì xǐhuan de yì jiā fàndiàn.',
        fr: "Bonjour à tous, aujourd'hui je voudrais parler de mon restaurant préféré.",
      },
      {
        zh: '我最喜欢的一家饭店是学校附近的一家四川菜馆。',
        py: 'Wǒ zuì xǐhuan de yì jiā fàndiàn shì xuéxiào fùjìn de yì jiā Sìchuān càiguǎn.',
        fr: "Mon restaurant préféré est un restaurant sichuanais près de l'école.",
      },
      {
        zh: '我常常和同学一起去，走路只要十分钟。',
        py: 'Wǒ chángcháng hé tóngxué yìqǐ qù, zǒulù zhǐ yào shí fēnzhōng.',
        fr: "J'y vais souvent avec des camarades, c'est à seulement dix minutes à pied.",
      },
      {
        zh: '那里的环境非常舒适，服务员也很热情、周到。',
        py: 'Nàlǐ de huánjìng fēicháng shūshì, fúwùyuán yě hěn rèqíng, zhōudào.',
        fr: "L'ambiance y est très agréable, et les serveurs sont chaleureux et attentionnés.",
      },
      {
        zh: '每次我去那里，一拿起菜谱，就觉得非常饿。',
        py: 'Měi cì wǒ qù nàlǐ, yì ná qǐ càipǔ, jiù juéde fēicháng è.',
        fr: "Chaque fois que j'y vais, dès que je prends le menu, j'ai tout de suite très faim.",
      },
      {
        zh: '那里的菜很多，有鱼、有肉，也有很多青菜。',
        py: 'Nàlǐ de cài hěn duō, yǒu yú, yǒu ròu, yě yǒu hěn duō qīngcài.',
        fr: 'Il y a beaucoup de plats : du poisson, de la viande, et aussi beaucoup de légumes.',
      },
      {
        zh: '我通常会点一道麻婆豆腐。',
        py: 'Wǒ tōngcháng huì diǎn yí dào mápó dòufu.',
        fr: 'Je commande généralement un mapo tofu.',
      },
      {
        zh: '虽然我不太能吃辣，但是这道菜真的很地道，又好吃又便宜。',
        py: 'Suīrán wǒ bú tài néng chī là, dànshì zhè dào cài zhēn de hěn dìdao, yòu hǎochī yòu piányi.',
        fr: 'Bien que je ne supporte pas trop le piquant, ce plat est vraiment authentique, à la fois délicieux et bon marché.',
      },
      {
        zh: '吃辣的时候，我一边吃一边喝水。',
        py: 'Chī là de shíhou, wǒ yìbiān chī yìbiān hē shuǐ.',
        fr: "Quand je mange épicé, je bois de l'eau en même temps.",
      },
      {
        zh: '不过，有时候菜的分量太大了，我一个人实在吃不了。',
        py: 'Búguò, yǒu shíhou cài de fènliàng tài dà le, wǒ yí ge rén shízài chī bu liǎo.',
        fr: "Cependant, les portions sont parfois trop grandes : seul, je n'arrive vraiment pas à tout finir.",
      },
      {
        zh: '所以我常常把剩下的菜打包带回宿舍。',
        py: 'Suǒyǐ wǒ chángcháng bǎ shèngxià de cài dǎbāo dài huí sùshè.',
        fr: "Donc j'emporte souvent les restes au dortoir.",
      },
      {
        zh: '总的来说，这是一家非常好的饭馆。',
        py: 'Zǒng de lái shuō, zhè shì yì jiā fēicháng hǎo de fànguǎn.',
        fr: "Dans l'ensemble, c'est un très bon restaurant.",
      },
      {
        zh: '如果你有机会来广州，我一定带你去尝尝。谢谢大家！',
        py: 'Rúguǒ nǐ yǒu jīhuì lái Guǎngzhōu, wǒ yídìng dài nǐ qù chángchang. Xièxie dàjiā!',
        fr: "Si tu as l'occasion de venir à Guangzhou, je t'y emmènerai goûter. Merci à tous !",
      },
    ],
    words: [
      {
        zh: '饭店',
        py: 'fàndiàn',
        fr: 'restaurant',
      },
      {
        zh: '附近',
        py: 'fùjìn',
        fr: 'à proximité',
      },
      {
        zh: '走路',
        py: 'zǒulù',
        fr: 'marcher, aller à pied',
      },
      {
        zh: '环境',
        py: 'huánjìng',
        fr: 'cadre, environnement',
      },
      {
        zh: '舒适',
        py: 'shūshì',
        fr: 'confortable',
      },
      {
        zh: '服务员',
        py: 'fúwùyuán',
        fr: 'serveur',
      },
      {
        zh: '热情',
        py: 'rèqíng',
        fr: 'chaleureux',
      },
      {
        zh: '周到',
        py: 'zhōudào',
        fr: 'attentionné',
      },
      {
        zh: '菜谱',
        py: 'càipǔ',
        fr: 'menu, carte',
      },
      {
        zh: '青菜',
        py: 'qīngcài',
        fr: 'légumes verts',
      },
      {
        zh: '通常',
        py: 'tōngcháng',
        fr: "d'habitude",
      },
      {
        zh: '地道',
        py: 'dìdao',
        fr: 'authentique',
      },
      {
        zh: '便宜',
        py: 'piányi',
        fr: 'bon marché',
      },
      {
        zh: '分量',
        py: 'fènliàng',
        fr: 'portion, quantité',
      },
      {
        zh: '打包',
        py: 'dǎbāo',
        fr: 'emporter les restes',
      },
      {
        zh: '宿舍',
        py: 'sùshè',
        fr: 'dortoir',
      },
    ],
    glossary: [],
    hanzi: [],
    grammar: [
      {
        pattern: '一边……一边……',
        py: 'yìbiān … yìbiān …',
        fr: 'Faire deux actions en même temps.',
        keyword: '一边',
        sentence: 8,
      },
      {
        pattern: '虽然……但是……',
        py: 'suīrán … dànshì …',
        fr: 'Bien que… (mais)…',
        keyword: '虽然',
        sentence: 7,
      },
      {
        pattern: '一……就……',
        py: 'yī … jiù …',
        fr: 'Dès que… , tout de suite…',
        keyword: '就',
        sentence: 4,
      },
      {
        pattern: '把 + objet + verbe',
        py: 'bǎ …',
        fr: "Mettre l'objet avant le verbe, pour dire ce qu'on en fait.",
        keyword: '把',
        sentence: 10,
      },
    ],
  },
  {
    id: 's2',
    subject: 'boya',
    title: {
      zh: '谈谈你现在的校园和校园生活',
      py: 'tántan nǐ xiànzài de xiàoyuán hé xiàoyuán shēnghuó',
      fr: 'Parlez de votre campus et de votre vie sur le campus',
    },
    sentences: [
      {
        zh: '大家好，今天我想谈谈我现在的校园和校园生活。',
        py: 'Dàjiā hǎo, jīntiān wǒ xiǎng tántan wǒ xiànzài de xiàoyuán hé xiàoyuán shēnghuó.',
        fr: "Bonjour à tous, aujourd'hui je voudrais parler de mon campus et de ma vie sur le campus.",
      },
      {
        zh: '我在华南师范大学学习汉语，学校在广州。',
        py: 'Wǒ zài Huánán Shīfàn Dàxué xuéxí Hànyǔ, xuéxiào zài Guǎngzhōu.',
        fr: "J'étudie le chinois à l'Université normale de Chine du Sud, l'école est à Guangzhou.",
      },
      {
        zh: '我对我们学校的印象非常好。',
        py: 'Wǒ duì wǒmen xuéxiào de yìnxiàng fēicháng hǎo.',
        fr: "J'ai une très bonne impression de notre école.",
      },
      {
        zh: '我们的校园不但很大，而且非常漂亮。',
        py: 'Wǒmen de xiàoyuán búdàn hěn dà, érqiě fēicháng piàoliang.',
        fr: 'Notre campus est non seulement grand, mais aussi très beau.',
      },
      {
        zh: '校园里有很多树和花，空气很新鲜。',
        py: 'Xiàoyuán lǐ yǒu hěn duō shù hé huā, kōngqì hěn xīnxiān.',
        fr: "Sur le campus il y a beaucoup d'arbres et de fleurs, l'air est très pur.",
      },
      {
        zh: '在校园里，什么设施都有。',
        py: 'Zài xiàoyuán lǐ, shénme shèshī dōu yǒu.',
        fr: "Sur le campus, il y a toutes sortes d'installations.",
      },
      {
        zh: '有健身房，也有超市，生活非常方便。',
        py: 'Yǒu jiànshēnfáng, yě yǒu chāoshì, shēnghuó fēicháng fāngbiàn.',
        fr: 'Il y a une salle de sport et un supermarché : la vie est très pratique.',
      },
      {
        zh: '学校的食堂菜很多，而且很便宜。',
        py: 'Xuéxiào de shítáng cài hěn duō, érqiě hěn piányi.',
        fr: 'La cantine propose beaucoup de plats, et en plus ils sont bon marché.',
      },
      {
        zh: '图书馆里非常安静，是我最喜欢去的地方。',
        py: 'Túshūguǎn lǐ fēicháng ānjìng, shì wǒ zuì xǐhuan qù de dìfang.',
        fr: "La bibliothèque est très calme, c'est l'endroit où je préfère aller.",
      },
      {
        zh: '每天上午我上课，下午先去图书馆学习，然后去健身房运动。',
        py: 'Měi tiān shàngwǔ wǒ shàngkè, xiàwǔ xiān qù túshūguǎn xuéxí, ránhòu qù jiànshēnfáng yùndòng.',
        fr: "Chaque matin j'ai cours ; l'après-midi je vais d'abord étudier à la bibliothèque, puis faire du sport à la salle.",
      },
      {
        zh: '我在这里认识了很多来自不同国家的朋友。',
        py: 'Wǒ zài zhèlǐ rènshi le hěn duō láizì bùtóng guójiā de péngyou.',
        fr: "Ici, j'ai rencontré beaucoup d'amis venant de différents pays.",
      },
      {
        zh: '现在，我对校园已经非常熟悉了。',
        py: 'Xiànzài, wǒ duì xiàoyuán yǐjīng fēicháng shúxī le.',
        fr: 'Maintenant, je connais déjà très bien le campus.',
      },
      {
        zh: '我觉得我的校园生活越来越有趣，我哪儿都想去看看。谢谢大家！',
        py: 'Wǒ juéde wǒ de xiàoyuán shēnghuó yuè lái yuè yǒuqù, wǒ nǎr dōu xiǎng qù kànkan. Xièxie dàjiā!',
        fr: "Je trouve ma vie sur le campus de plus en plus intéressante ; j'ai envie d'aller voir partout. Merci à tous !",
      },
    ],
    words: [
      {
        zh: '校园',
        py: 'xiàoyuán',
        fr: 'campus',
      },
      {
        zh: '印象',
        py: 'yìnxiàng',
        fr: 'impression',
      },
      {
        zh: '漂亮',
        py: 'piàoliang',
        fr: 'beau, joli',
      },
      {
        zh: '空气',
        py: 'kōngqì',
        fr: 'air',
      },
      {
        zh: '新鲜',
        py: 'xīnxiān',
        fr: 'frais, pur',
      },
      {
        zh: '设施',
        py: 'shèshī',
        fr: 'installations, équipements',
      },
      {
        zh: '健身房',
        py: 'jiànshēnfáng',
        fr: 'salle de sport',
      },
      {
        zh: '超市',
        py: 'chāoshì',
        fr: 'supermarché',
      },
      {
        zh: '方便',
        py: 'fāngbiàn',
        fr: 'pratique',
      },
      {
        zh: '食堂',
        py: 'shítáng',
        fr: 'cantine',
      },
      {
        zh: '图书馆',
        py: 'túshūguǎn',
        fr: 'bibliothèque',
      },
      {
        zh: '安静',
        py: 'ānjìng',
        fr: 'calme, silencieux',
      },
      {
        zh: '认识',
        py: 'rènshi',
        fr: 'faire la connaissance de',
      },
      {
        zh: '国家',
        py: 'guójiā',
        fr: 'pays',
      },
      {
        zh: '熟悉',
        py: 'shúxī',
        fr: 'bien connaître (un lieu)',
      },
      {
        zh: '有趣',
        py: 'yǒuqù',
        fr: 'intéressant, amusant',
      },
    ],
    glossary: [],
    hanzi: [],
    grammar: [
      {
        pattern: '不但……而且……',
        py: 'búdàn … érqiě …',
        fr: 'Non seulement… mais aussi…',
        keyword: '不但',
        sentence: 3,
      },
      {
        pattern: '先……然后……',
        py: 'xiān … ránhòu …',
        fr: "D'abord… , ensuite…",
        keyword: '然后',
        sentence: 9,
      },
      {
        pattern: '越来越 + adjectif',
        py: 'yuè lái yuè …',
        fr: 'De plus en plus…',
        keyword: '越来越',
        sentence: 12,
      },
      {
        pattern: '对……的印象',
        py: 'duì … de yìnxiàng',
        fr: "Avoir une impression de quelque chose ou de quelqu'un.",
        keyword: '对',
        sentence: 2,
      },
    ],
  },
  {
    id: 's3',
    subject: 'boya',
    title: {
      zh: '谈谈你学习汉语的目的',
      py: 'tántan nǐ xuéxí Hànyǔ de mùdì',
      fr: 'Parlez du but de votre apprentissage du chinois',
    },
    sentences: [
      {
        zh: '大家好，今天我想谈谈我学习汉语的目的。',
        py: 'Dàjiā hǎo, jīntiān wǒ xiǎng tántan wǒ xuéxí Hànyǔ de mùdì.',
        fr: "Bonjour à tous, aujourd'hui je voudrais parler du but de mon apprentissage du chinois.",
      },
      {
        zh: '我来自几内亚，现在在华南师范大学学习汉语。',
        py: 'Wǒ láizì Jǐnèiyà, xiànzài zài Huánán Shīfàn Dàxué xuéxí Hànyǔ.',
        fr: "Je viens de Guinée et j'étudie actuellement le chinois à l'Université normale de Chine du Sud.",
      },
      {
        zh: '我学习汉语是为了以后能在中国工作。',
        py: 'Wǒ xuéxí Hànyǔ shì wèile yǐhòu néng zài Zhōngguó gōngzuò.',
        fr: "J'apprends le chinois pour pouvoir travailler en Chine plus tard.",
      },
      {
        zh: '现在很多非洲人来中国做生意，所以会说汉语的人越来越重要。',
        py: 'Xiànzài hěn duō Fēizhōu rén lái Zhōngguó zuò shēngyi, suǒyǐ huì shuō Hànyǔ de rén yuè lái yuè zhòngyào.',
        fr: "Beaucoup d'Africains viennent faire du commerce en Chine, donc ceux qui parlent chinois sont de plus en plus importants.",
      },
      {
        zh: '我特别喜欢中国文化，所以希望能说一口流利的中文。',
        py: 'Wǒ tèbié xǐhuan Zhōngguó wénhuà, suǒyǐ xīwàng néng shuō yì kǒu liúlì de Zhōngwén.',
        fr: "J'aime particulièrement la culture chinoise, donc j'espère parler un chinois courant.",
      },
      {
        zh: '我也想多交一些中国朋友，了解他们的生活。',
        py: 'Wǒ yě xiǎng duō jiāo yìxiē Zhōngguó péngyou, liǎojiě tāmen de shēnghuó.',
        fr: "Je veux aussi me faire plus d'amis chinois et comprendre leur vie.",
      },
      {
        zh: '为了学好汉语，我每天都很认真。',
        py: 'Wèile xué hǎo Hànyǔ, wǒ měi tiān dōu hěn rènzhēn.',
        fr: 'Pour bien apprendre le chinois, je travaille sérieusement chaque jour.',
      },
      {
        zh: '每天，我先复习生词，然后做练习。',
        py: 'Měi tiān, wǒ xiān fùxí shēngcí, ránhòu zuò liànxí.',
        fr: "Chaque jour, je révise d'abord le vocabulaire, puis je fais des exercices.",
      },
      {
        zh: '下课以后，我常常和同学一起练习口语。',
        py: 'Xiàkè yǐhòu, wǒ chángcháng hé tóngxué yìqǐ liànxí kǒuyǔ.',
        fr: "Après les cours, je pratique souvent l'oral avec mes camarades.",
      },
      {
        zh: '我还喜欢一边听中文歌，一边学汉语，这让我觉得很放松。',
        py: 'Wǒ hái xǐhuan yìbiān tīng Zhōngwén gē, yìbiān xué Hànyǔ, zhè ràng wǒ juéde hěn fàngsōng.',
        fr: "J'aime aussi apprendre le chinois en écoutant des chansons chinoises, ça me détend.",
      },
      {
        zh: '有时候我也一边看中国电视剧，一边学习新的词语。',
        py: 'Yǒu shíhou wǒ yě yìbiān kàn Zhōngguó diànshìjù, yìbiān xuéxí xīn de cíyǔ.',
        fr: 'Parfois je regarde aussi des séries chinoises tout en apprenant de nouveaux mots.',
      },
      {
        zh: '虽然汉语很难，特别是声调和汉字，但是我不想放弃。',
        py: 'Suīrán Hànyǔ hěn nán, tèbié shì shēngdiào hé Hànzì, dànshì wǒ bù xiǎng fàngqì.',
        fr: 'Même si le chinois est difficile, surtout les tons et les caractères, je ne veux pas abandonner.',
      },
      {
        zh: '我相信只要努力，就一定能学好。谢谢大家！',
        py: 'Wǒ xiāngxìn zhǐyào nǔlì, jiù yídìng néng xué hǎo. Xièxie dàjiā!',
        fr: "Je crois que tant que je travaille dur, je réussirai à bien l'apprendre. Merci à tous !",
      },
    ],
    words: [
      {
        zh: '目的',
        py: 'mùdì',
        fr: 'but, objectif',
      },
      {
        zh: '生意',
        py: 'shēngyi',
        fr: 'commerce, affaires',
      },
      {
        zh: '重要',
        py: 'zhòngyào',
        fr: 'important',
      },
      {
        zh: '文化',
        py: 'wénhuà',
        fr: 'culture',
      },
      {
        zh: '流利',
        py: 'liúlì',
        fr: 'courant, fluide (parler)',
      },
      {
        zh: '了解',
        py: 'liǎojiě',
        fr: 'comprendre, bien connaître',
      },
      {
        zh: '认真',
        py: 'rènzhēn',
        fr: 'sérieux, appliqué',
      },
      {
        zh: '复习',
        py: 'fùxí',
        fr: 'réviser',
      },
      {
        zh: '生词',
        py: 'shēngcí',
        fr: 'mots nouveaux',
      },
      {
        zh: '练习',
        py: 'liànxí',
        fr: "s'exercer, exercice",
      },
      {
        zh: '口语',
        py: 'kǒuyǔ',
        fr: 'langue orale',
      },
      {
        zh: '放松',
        py: 'fàngsōng',
        fr: 'se détendre',
      },
      {
        zh: '声调',
        py: 'shēngdiào',
        fr: 'les tons',
      },
      {
        zh: '放弃',
        py: 'fàngqì',
        fr: 'abandonner',
      },
      {
        zh: '相信',
        py: 'xiāngxìn',
        fr: 'croire, être convaincu',
      },
      {
        zh: '努力',
        py: 'nǔlì',
        fr: 'faire des efforts',
      },
    ],
    glossary: [],
    hanzi: [],
    grammar: [
      {
        pattern: '为了 + but',
        py: 'wèile …',
        fr: 'Pour, dans le but de…',
        keyword: '为了',
        sentence: 6,
      },
      {
        pattern: '只要……就……',
        py: 'zhǐyào … jiù …',
        fr: 'Du moment que… , alors…',
        keyword: '只要',
        sentence: 12,
      },
      {
        pattern: '……，所以……',
        py: '… , suǒyǐ …',
        fr: '…, donc…',
        keyword: '所以',
        sentence: 4,
      },
      {
        pattern: '特别是……',
        py: 'tèbié shì …',
        fr: 'Surtout, en particulier…',
        keyword: '特别是',
        sentence: 11,
      },
    ],
  },
  {
    id: 's4',
    subject: 'boya',
    title: {
      zh: '谈谈你最难忘的一次旅行',
      py: 'tántan nǐ zuì nánwàng de yí cì lǚxíng',
      fr: 'Parlez de votre voyage le plus inoubliable',
    },
    sentences: [
      {
        zh: '大家好，今天我想说说我最难忘的一次旅行。',
        py: 'Dàjiā hǎo, jīntiān wǒ xiǎng shuōshuo wǒ zuì nánwàng de yí cì lǚxíng.',
        fr: "Bonjour à tous, aujourd'hui je voudrais parler de mon voyage le plus inoubliable.",
      },
      {
        zh: '去年夏天，我和朋友去了云南。',
        py: 'Qùnián xiàtiān, wǒ hé péngyou qù le Yúnnán.',
        fr: "L'été dernier, je suis allé au Yunnan avec un ami.",
      },
      {
        zh: '我对那里的山和水很感兴趣。',
        py: 'Wǒ duì nàlǐ de shān hé shuǐ hěn gǎn xìngqù.',
        fr: "Je m'intéresse aux montagnes et aux rivières de là-bas.",
      },
      {
        zh: '我们先坐飞机，然后坐火车。',
        py: 'Wǒmen xiān zuò fēijī, ránhòu zuò huǒchē.',
        fr: "Nous avons d'abord pris l'avion, puis le train.",
      },
      {
        zh: '那里的天很蓝，空气很好。',
        py: 'Nàlǐ de tiān hěn lán, kōngqì hěn hǎo.',
        fr: "Là-bas, le ciel est très bleu et l'air est très bon.",
      },
      {
        zh: '除了看山以外，我们还去了很多老地方。',
        py: 'Chúle kàn shān yǐwài, wǒmen hái qù le hěn duō lǎo dìfang.',
        fr: 'En plus de voir les montagnes, nous sommes aussi allés dans beaucoup de lieux anciens.',
      },
      {
        zh: '我们每天都吃很多好吃的菜。',
        py: 'Wǒmen měi tiān dōu chī hěn duō hǎochī de cài.',
        fr: 'Chaque jour, nous mangions beaucoup de bons plats.',
      },
      {
        zh: '我们一边走，一边拍照。',
        py: 'Wǒmen yìbiān zǒu, yìbiān pāizhào.',
        fr: 'Nous prenions des photos en marchant.',
      },
      {
        zh: '那里的人都很好，很热情。',
        py: 'Nàlǐ de rén dōu hěn hǎo, hěn rèqíng.',
        fr: 'Les gens là-bas étaient très gentils et très chaleureux.',
      },
      {
        zh: '这次旅行既开心又难忘。',
        py: 'Zhè cì lǚxíng jì kāixīn yòu nánwàng.',
        fr: 'Ce voyage a été à la fois joyeux et inoubliable.',
      },
      {
        zh: '现在我还常常想起那次旅行。',
        py: 'Xiànzài wǒ hái chángcháng xiǎngqǐ nà cì lǚxíng.',
        fr: "Aujourd'hui, je repense encore souvent à ce voyage.",
      },
      {
        zh: '以后我还想再去一次。谢谢大家！',
        py: 'Yǐhòu wǒ hái xiǎng zài qù yí cì. Xièxie dàjiā!',
        fr: "Plus tard, j'aimerais y retourner. Merci à tous !",
      },
    ],
    words: [
      {
        zh: '难忘',
        py: 'nánwàng',
        fr: 'inoubliable',
      },
      {
        zh: '旅行',
        py: 'lǚxíng',
        fr: 'voyage, voyager',
      },
      {
        zh: '去年',
        py: 'qùnián',
        fr: "l'année dernière",
      },
      {
        zh: '夏天',
        py: 'xiàtiān',
        fr: 'été',
      },
      {
        zh: '朋友',
        py: 'péngyou',
        fr: 'ami',
      },
      {
        zh: '山',
        py: 'shān',
        fr: 'montagne',
      },
      {
        zh: '飞机',
        py: 'fēijī',
        fr: 'avion',
      },
      {
        zh: '火车',
        py: 'huǒchē',
        fr: 'train',
      },
      {
        zh: '蓝',
        py: 'lán',
        fr: 'bleu',
      },
      {
        zh: '空气',
        py: 'kōngqì',
        fr: 'air',
      },
      {
        zh: '地方',
        py: 'dìfang',
        fr: 'endroit',
      },
      {
        zh: '好吃',
        py: 'hǎochī',
        fr: 'délicieux',
      },
      {
        zh: '拍照',
        py: 'pāizhào',
        fr: 'prendre des photos',
      },
      {
        zh: '热情',
        py: 'rèqíng',
        fr: 'chaleureux',
      },
      {
        zh: '开心',
        py: 'kāixīn',
        fr: 'joyeux, content',
      },
      {
        zh: '想起',
        py: 'xiǎngqǐ',
        fr: 'se rappeler, repenser à',
      },
    ],
    glossary: [],
    hanzi: [],
    grammar: [
      {
        pattern: '对……感兴趣',
        py: 'duì … gǎn xìngqù',
        fr: "S'intéresser à…",
        keyword: '对',
        sentence: 2,
      },
      {
        pattern: '除了……以外，还……',
        py: 'chúle … yǐwài, hái …',
        fr: 'En plus de… , aussi…',
        keyword: '除了',
        sentence: 5,
      },
      {
        pattern: '既……又……',
        py: 'jì … yòu …',
        fr: 'À la fois… et…',
        keyword: '既',
        sentence: 9,
      },
      {
        pattern: '先……然后……',
        py: 'xiān … ránhòu …',
        fr: "D'abord… , ensuite…",
        keyword: '先',
        sentence: 3,
      },
    ],
  },
];
