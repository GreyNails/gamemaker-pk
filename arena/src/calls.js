// Original English tournament lines. The labels are also used for closed captions.
export const calls={
 choose:'Choose your fighter!', arena:'Choose your arena!', ready:'Get ready!',
 round1:'Round one!',round2:'Round two!',round3:'Round three!',round4:'Round four!',final:'Final round!',
 fight:'Fight!',ko:'Knockout!',time:"Time's up!",draw:'Draw!',extra:'Sudden death!',
 one:'Player one wins!',two:'Player two wins!',perfect:'Perfect victory!',
 first:'First strike!',counter:'Counter!',break:'Guard shattered!',release:'Breakout!',parry:'Reversal!',
 rush:'Relentless!',streak:'Unstoppable!',danger:'Ten seconds!',power:'Power surge!',
 victory:'Victory!'
}
import {newCalls} from './expansion.js'
export const entrances={
 ...newCalls,
 lin:{select:'偏要与你争个高低。',throw:'请回吧。',win:'承让了。',break:'休想！',parry:'来迟了。'},
 iori:{select:'哼，别后悔。',throw:'滚开！',win:'真没劲。',break:'够了！',parry:'太慢了。'},
 star:{select:'嘿嘿，轮到我啦！',throw:'抱一个！',win:'我赢了？我赢啦！',break:'走开啦！',parry:'没打着！'}
}
