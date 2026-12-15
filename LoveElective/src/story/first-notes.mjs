// A conversation that follows each first chapter. Neither reply is a score check.
export const FIRST_NOTES = {
  qingge: {
    incoming: ['有件正事。你剛才在圖書館滑那一下，膝蓋還好嗎？', 'Official business. Is your knee all right after that slip in the library?'],
    choices: [
      {
        answer: ['妳有特地回頭看我喔？', 'You turned to check on me?'],
        reply: ['……我一直在看，哪用回頭。', '…I never looked away.'],
        reunion: ['今天走慢一點。你每次看著我，就忘了看路。', 'Easy there. Every time you look at me, you forget where you’re going.'],
      },
      {
        answer: ['沒事。下次我幫忙把書排好。', 'I’m fine. I’ll help shelve the books next time.'],
        reply: ['好。靠窗那一排留給你，我也在那邊。', 'All right. Take the row by the window. That’s where I’ll be.'],
        reunion: ['我好像把書排得太快了。想了想，還是留了兩本給你。', 'I shelved them a little too quickly. I did leave two books for you.'],
      },
    ],
  },
  linxia: {
    incoming: ['欸，飲料我喝完了。瓶蓋有寫再來一瓶耶！', 'Hey, I finished my drink. Guess what? The cap says I won another one!'],
    choices: [
      {
        answer: ['那下一瓶，換妳請我。', 'Then the next drink is on you.'],
        reply: ['可以啊。你要冰的，還是我跑去買、回來剛好不冰的？', 'Sure. Ice cold, or lukewarm by the time I run it over to you?'],
        reunion: ['別笑，我跑太快，一路搖成氣泡飲了。你幫我開。', 'Don’t laugh. I ran so fast I shook it into soda. You open it.'],
      },
      {
        answer: ['我比較想再來一圈。', 'I’d rather have another lap.'],
        reply: ['好喔，截圖了。這次不准賴皮！', 'Screenshot saved. No backing out!'],
        reunion: ['剛才看到你，我差點就開始熱身了。說好的一圈還算數吧？', 'I nearly started stretching when I saw you. We’re still on for that lap, right?'],
      },
    ],
  },
  wanqing: {
    incoming: ['速寫本闔起來才發現，你的側臉印到對面那一頁了。', 'I closed my sketchbook and your profile rubbed off on the opposite page.'],
    choices: [
      {
        answer: ['那一頁可以送我嗎？', 'Could I have that page?'],
        reply: ['可以呀。你拿倒過來的，我留原來的。', 'Of course. You take the mirror image. I’ll keep the original.'],
        reunion: ['你的那一頁我沒撕。想說，趁兩張還靠在一起，先讓你看看。', 'I haven’t torn out your page yet. I want you to see them side by side.'],
      },
      {
        answer: ['另一頁應該畫妳才對。', 'You belong on the other page.'],
        reply: ['那你下次要坐久一點。我畫自己很慢。', 'Then sit a little longer next time. I’m slow at drawing myself.'],
        reunion: ['我試著畫了自己。怪了，眼睛怎麼一直往你那一頁看。', 'I tried drawing myself. Funny how my eyes keep drifting to your page.'],
      },
    ],
  },
  xinglan: {
    incoming: ['隔音門有修了。你站外面，現在聽不到了。', 'They fixed the soundproof door. You won’t hear anything outside now.'],
    choices: [
      {
        answer: ['那我可以坐裡面嗎？', 'Can I sit inside, then?'],
        reply: ['靠牆有張椅子。上面那件外套是我的，別坐到。', 'There’s a chair by the wall. Don’t sit on my jacket.'],
        reunion: ['那張椅子我有幫你留。外套放著，才不會有人坐走。', 'I saved you that chair. The jacket keeps people off it.'],
      },
      {
        answer: ['妳唱完我再敲門。', 'I’ll knock when you finish.'],
        reply: ['你又聽不到，怎麼知道我唱完了？', 'How will you know if you can’t hear me?'],
        reunion: ['我想到辦法了。最後一句唱完，換我敲門。你要在喔。', 'I’ve got it. I’ll knock after the last line. You’d better be there.'],
      },
    ],
  },
  zhiwei: {
    incoming: ['電源線我貼好了。黃色那一圈，專門給你看的。', 'I taped down the power cord. That yellow ring is just for you.'],
    choices: [
      {
        answer: ['收到。我下次繞路去找妳。', 'Got it. I’ll take the long way around to see you.'],
        reply: ['也不用繞那麼遠。走我這邊就好。', 'No need to go that far. Come round my side.'],
        reunion: ['等一下，你真的繞了喔？我旁邊的位置都幫你空好了。', 'Wait, you really went around? I cleared the seat next to me for you.'],
      },
      {
        answer: ['妳現在存檔了嗎？', 'Have you saved your work?'],
        reply: ['存了。剛剛回你之前又存了一次。', 'Yes. And again just before I hit send.'],
        reunion: ['現在只要你一出現，我就會想按儲存。這算哪門子的反射動作啊。', 'Every time I see you I want to hit Save. What kind of reflex is that?'],
      },
    ],
  },
  tangmi: {
    incoming: ['快問快答。上次幫你畫愛心的店員叫什麼名字？', 'Pop quiz! What’s the name of the barista who drew your heart?'],
    choices: [
      {
        answer: ['唐蜜，蜜糖的蜜。', 'Tang Mi. Mi for honey.'],
        reply: ['滿分！奶油幫你留著，別讓它等太久。', 'Full marks! I saved you some cream. Don’t keep it waiting.'],
        reunion: ['你那份奶油我差點自己吃掉。還好，你有來。', 'I almost ate your cream myself. Good thing you came.'],
      },
      {
        answer: ['想再聽她親口跟我說一次。', 'I’d like to hear her tell me again.'],
        reply: ['學弟，這樣算作弊喔。下次來補考。', 'That’s cheating, freshman. Come back for a resit.'],
        reunion: ['補考改口試。來，看著我，叫一次我的名字。', 'It’s an oral exam now. Look at me and say my name.'],
      },
    ],
  },
  bailu: {
    incoming: ['你離開以後，獵戶座旁邊有一顆流星。', 'After you left, a meteor passed right by Orion.'],
    choices: [
      {
        answer: ['那妳有許願嗎？', 'Did you make a wish?'],
        reply: ['有。這次來得及。', 'I did. In time, for once.'],
        reunion: ['上次那個願望……嗯，已經在我面前了。', 'That wish I made… well, it’s standing right in front of me.'],
      },
      {
        answer: ['下次可以叫我一起看。', 'Call me next time. We can watch together.'],
        reply: ['流星不等人。你要早一點來。', 'Meteors won’t wait. Come early.'],
        reunion: ['我多帶了一塊墊子。這樣等不到流星，也可以躺著聊天。', 'I brought an extra mat. Even if there are no meteors, we can lie down and talk.'],
      },
    ],
  },
};
