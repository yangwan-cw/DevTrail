from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, Preformatted, KeepTogether
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from xml.sax.saxutils import escape
pdfmetrics.registerFont(TTFont('CN','/System/Library/Fonts/Supplemental/Arial Unicode.ttf'))
font='CN'; ink=colors.HexColor('#24364B'); teal=colors.HexColor('#176B69')
styles={
 'body':ParagraphStyle('body',fontName=font,fontSize=10.5,leading=17,spaceAfter=8,textColor=ink,wordWrap='CJK'),
 'h1':ParagraphStyle('h1',fontName=font,fontSize=19,leading=27,spaceAfter=16,textColor=teal),
 'h2':ParagraphStyle('h2',fontName=font,fontSize=13,leading=20,spaceBefore=10,spaceAfter=7,textColor=teal,keepWithNext=True),
 'small':ParagraphStyle('small',fontName=font,fontSize=9,leading=14,textColor=ink,wordWrap='CJK'),
 'code':ParagraphStyle('code',fontName=font,fontSize=9,leading=14,textColor=ink,leftIndent=10,spaceBefore=4,spaceAfter=10),
}
story=[]
def p(t,style='body'): story.append(Paragraph(escape(t),styles[style]))
def h(t):p(t,'h2')
def page(t):
 if story:story.append(PageBreak())
 p(t,'h1')
def code(t):
 story.append(Table([[Preformatted(t,styles['code'])]],colWidths=[475],style=TableStyle([('BACKGROUND',(0,0),(-1,-1),colors.HexColor('#F1F5F8')),('BOX',(0,0),(-1,-1),.4,colors.HexColor('#D8E1E8')),('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),5)])))
 story.append(Spacer(1,8))
def table(rows,widths):
 data=[[Paragraph(escape(c),styles['small']) for c in r] for r in rows]
 t=Table(data,colWidths=widths,repeatRows=1,hAlign='LEFT')
 t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),colors.HexColor('#DEEFEB')),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.HexColor('#F6F8FA')]),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),9),('RIGHTPADDING',(0,0),(-1,-1),9),('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),8),('LINEBELOW',(0,0),(-1,0),.8,teal),('LINEBELOW',(0,1),(-1,-1),.3,colors.HexColor('#DBE3EA'))]))
 story.append(t);story.append(Spacer(1,12))
page('CSS 显示类型与普通文档流\n教学质量评估与改进建议')
p('从技术准确性来看，这篇文章基本没有严重问题。但从教学质量、知识递进、初学者理解难度来看，我认为还不够好。')
p('最主要的问题是：它告诉了读者很多 CSS 布局现象，却没有真正建立起 CSS 布局的知识体系。')
p('尤其是你之前对 BFC、IFC、块级盒子、行内盒子感到困惑，这篇文章并不能很好地解决这些问题。')
h('一、逐项评分')
table([['评价维度','评分','原因'],['技术准确性','8/10','核心描述基本正确'],['内容完整性','6/10','缺少普通流布局的核心机制'],['通俗易懂','5/10','抽象概念多，解释不足'],['知识递进','4/10','从显示类型直接跳到定位'],['示例质量','7/10','relative 实验不错，但其他内容缺少实验'],['浏览器原理深度','6/10','提到了概念，却没有解释底层关系']],[105,60,310])
h('二、最大的问题：标题与内容不匹配')
p('标题是“CSS 显示类型与普通文档流”，读者最希望弄清楚的是普通流、盒子、display 与格式化上下文之间的关系。当前内容却很快转向定位、浮动和层叠上下文，打断了学习节奏。')
page('二、标题与内容的关系（续）')
p('读者进入这一章，最希望弄清楚的是：')
for t in ['1. 什么是普通文档流？为什么浏览器需要它？','2. 什么是块级盒子、行内级盒子？','3. display 究竟控制什么？','4. 普通块级盒子为什么从上往下排列？','5. 行内内容为什么能够排在同一行？','6. 什么是行盒？为什么会产生行盒？','7. 普通流、BFC、IFC 之间是什么关系？']:p(t)
p('但是，文章没有按照这条路线进行。当前路线是：')
code('普通流概念\n→ display 外部与内部布局\n→ 行内图片的 baseline\n→ relative / absolute\n→ 浮动与绝对定位\n→ 包含块和层叠上下文')
p('刚开始学习布局的基本规则，马上就进入定位、浮动、层叠上下文等更高级的内容。这会打断学习节奏。')
h('三、具体哪些地方讲得不好？')
h('1. “普通流到底是什么”——7/10')
p('原文：“没有浮动、绝对定位等特殊安排时，内容主要按照文档顺序参与正常布局。”')
p('这句话方向正确，但是缺少解释。应该先回答一个更基础的问题：如果 CSS 没有给元素设置任何坐标，浏览器为什么仍然知道应该把元素放在哪里？')
code('<div>第一个盒子</div>\n<div>第二个盒子</div>\n<div>第三个盒子</div>')
p('即使没有设置 top、left，浏览器仍然能够自动排列它们。这背后就涉及普通流中的布局规则。只有先解释这个问题，读者才知道为什么需要学习普通文档流。')
page('三、具体问题与改进建议（续）')
h('2. “外部如何参与，内部怎样排布”——5/10')
p('原文：“inline-block 很适合说明两个观察方向：它对外像一个行内级整体，可与文字同排；对内能容纳块级内容，并建立独立 BFC。”')
p('技术上基本正确，但读者可能连块级和行内级都没有完全理解，就开始接触外部显示类型、内部显示类型以及 BFC。建议先用下面的表格建立基础：')
table([['CSS','外部参与方式','内部布局方式'],['display: block','块级','Flow'],['display: inline','行内级','Flow'],['display: inline-block','行内级','Flow-root'],['display: flex','块级','Flex'],['display: inline-flex','行内级','Flex'],['display: grid','块级','Grid']],[200,130,145])
p('然后再解释：外部显示类型决定盒子如何参与父级布局；内部显示类型决定它如何排列自己的内容。这比直接讲 inline-block 创建 BFC 更符合教学顺序。')
h('3. “行盒解释了图片下方的缝隙”——5/10')
p('这一节选题很好，但位置不合适。前面还没有系统介绍 IFC、行盒（Line Box）、行内盒（Inline Box）、baseline 如何参与行内对齐，以及 line-height 如何影响行盒高度，就开始解释图片下面的缝隙。')
p('读者很难真正理解原因，最终可能只记住下面的写法，而不知道为什么能解决问题：')
code('img {\n  display: block;\n}')
p('建议先介绍 IFC 和行盒，再把图片缝隙作为综合案例。')
page('三、具体问题与改进建议（续）')
h('4. “relative 为什么不会把后面的元素推开”——8/10')
p('这一节本身写得不错。它解释了相对定位不会改变原有普通流占位，而且配合实验可以观察变化。')
p('但是，它不应该成为普通文档流章节的主要内容。建议移到“CSS 定位与浮动”章节。')
p('在本章只需要简短说明：普通流中的元素可以受到相对定位的视觉偏移，而绝对定位元素通常脱离普通流。')
h('5. “三类容易混淆的边界”——6/10')
p('当前列出了格式化上下文、定位包含块、层叠上下文。但这三个概念本身都比较难。如果前面没有解释，它们放在一起只能起到术语总结的作用。')
p('更推荐等读者分别学习完 BFC、定位和 z-index 后，再做这种横向对比。')
h('四、建议的完整章节目录')
p('第 7 章 · CSS 显示类型与普通文档流')
table([['小节','应回答的问题'],['1. 浏览器为什么需要布局规则？','没有设置坐标，元素为什么也能自动排列？'],['2. 什么是普通文档流（Normal Flow）？','普通流的作用、特点以及文档顺序。'],['3. CSS display 到底控制什么？','元素如何生成盒子，如何参与布局。'],['4. 块级与行内级有什么区别？','块级盒子、行内级盒子、非替换行内盒。'],['5. 外部显示类型与内部显示类型','block、inline、inline-block、flow-root。'],['6. 块级盒子是如何排列的？','块方向、可用宽度、普通块布局与外边距。'],['7. 行内内容是如何排列的？','IFC、行内盒、行盒、换行机制。'],['8. baseline 和 line-height 如何影响行盒？','基线对齐、行盒高度、图片下方缝隙。'],['9. 格式化上下文到底是什么？','为什么需要 BFC 和 IFC，它们分别负责什么。'],['10. 实验：观察不同 display 的布局行为','修改 display，观察宽度、换行与排列变化。']],[230,245])
page('五、最需要增加的一张关系图')
p('本章最缺少的，是一张解释元素、盒子、显示类型和格式化上下文之间关系的图。')
# Vector diagram using a custom flowable.
from reportlab.platypus import Flowable
class Diagram(Flowable):
 def __init__(self): Flowable.__init__(self);self.width=475;self.height=350
 def draw(self):
  c=self.canv
  def box(x,y,w,h,lines):
   c.setFillColor(colors.HexColor('#EEF5F6'));c.setStrokeColor(colors.HexColor('#87AAA9'));c.roundRect(x,y,w,h,6,fill=1,stroke=1)
   c.setFillColor(ink);c.setFont(font,10)
   for i,line in enumerate(lines):c.drawCentredString(x+w/2,y+h/2+(len(lines)-1)*8-i*16-3,line)
  def arrow(x1,y1,x2,y2):
   c.setStrokeColor(teal);c.line(x1,y1,x2,y2);c.line(x2,y2,x2-3,y2+6);c.line(x2,y2,x2+3,y2+6)
  box(100,295,275,40,['HTML 元素 + CSS 样式']);arrow(237,295,237,277)
  box(100,230,275,47,['生成参与布局的 CSS 盒子','display：外部参与方式 + 内部布局模式'])
  c.setStrokeColor(teal);c.line(237,230,237,210);c.line(115,210,360,210)
  arrow(115,210,115,190);arrow(360,210,360,190)
  box(5,50,220,140,['普通块布局 · Block Formatting','','块盒 1','块盒 2','块盒 3','','在 BFC 中按块布局规则排列'])
  box(250,50,220,140,['普通行内布局 · Inline Formatting','','行盒 1','行盒 2','行盒 3','','在 IFC 中形成行盒并对齐'])
  c.setFillColor(ink);c.setFont(font,9);c.drawCentredString(237,20,'示意普通流中的两种典型排布方式，并非互斥层级。')
story.append(Diagram())
p('Flex 和 Grid 等具有自己的布局规则。块布局与行内布局也并非互斥层级：这张图要体现的是知识关系，而不是把所有布局强行分成两类。')
h('六、还有两点值得修正')
h('1. inline-block 与 BFC')
p('现代 CSS Display 规范可以从外部显示类型 inline 和内部显示类型 flow-root 来理解 inline-block。这样比简单说“inline-block 是行内元素，但创建 BFC”更容易建立统一模型。')
h('2. 普通流与 Flex / Grid')
p('不应直接把“普通流”和“Flex/Grid”描述成完全对立的概念。普通流涉及传统块布局与行内布局，Flex 和 Grid 则采用独立的布局模型。讨论时应明确：是在说元素自身的外部布局参与方式，还是它如何安排子项。')
page('七、最终建议')
p('我认为目前这套 CSS 教程有一个反复出现的问题：过于追求覆盖更多知识点，却没有给核心概念足够的解释空间。')
p('尤其是以下几个概念，值得分别花一个完整小节讲清楚：')
table([['核心概念','需要讲清楚的问题'],['普通文档流','为什么元素不用指定坐标也能排列？'],['display','为什么同一个 span 改成 block 就换行？'],['BFC','为什么创建新的块格式化上下文，会改变浮动和 margin 的行为？'],['IFC','为什么文字能换行，为什么浏览器需要行盒？']],[110,365])
p('建议这一章不要再扩充相对定位、绝对定位和浮动的内容，而是把块级布局与行内布局真正讲透。')
p('如果按上述结构重写，并给每个核心概念配一个小实验，这一章完全有机会从现在的 6 分提升到 9 分以上。')
def footer(c,doc):
 c.saveState();c.setStrokeColor(colors.HexColor('#DCE5EB'));c.line(60,45,535,45);c.setFont(font,8);c.setFillColor(colors.HexColor('#607588'));c.drawString(60,30,'CSS 显示类型与普通文档流 · 教学质量评估');c.drawRightString(535,30,str(doc.page));c.restoreState()
path='output/pdf/css-normal-flow-teaching-review.pdf'
doc=SimpleDocTemplate(path,pagesize=A4,rightMargin=60,leftMargin=60,topMargin=50,bottomMargin=60,title='CSS 显示类型与普通文档流：教学质量评估与改进建议',author='')
doc.build(story,onFirstPage=footer,onLaterPages=footer)
print(path)
