<?php
declare(strict_types=1);
function site_brand(bool $admin=false): string {
    global $appearance,$siteName;
    $image=$appearance['logo']??'';
    if ($image) {
        $mark = '<img class="site-logo" src="'.e(media($image)).'" alt="'.e($siteName).'">';
    } else {
        $mark = '<span class="'.($admin?'ad-brand-mark':'brand-mark').'">'.icon('camera', $admin ? 20 : 25).'</span>';
    }
    return $mark.'<span class="site-brand-name">'.e($siteName).($admin?'<small>WORKSPACE</small>':'<i></i>').'</span>';
}
function appearance_css(array $a): string {
    $css=':root{';foreach($a['colors'] as $key=>$value)$css.='--theme-'.strtolower(preg_replace('/([a-z])([A-Z])/','$1-$2',$key)).':'.gk_color($value).';';
    return $css.'}';
}
function home_card_style(array $c): string {
    return '--card-bg:'.$c['background'].';--card-text:'.$c['text'].';--card-overlay:'.$c['overlay'].';--card-opacity:'.($c['opacity']/100).';';
}
function product_card_style(string $id): string {
    global $appearance;$c=$appearance['productCards'][$id]??null;
    return $c?'--product-card-bg:'.$c['background'].';--product-card-text:'.$c['text'].';--product-image-bg:'.$c['imageBackground'].';':'';
}
function home_card(array $c,string $class='',string $iconName='arrow'): void {
    if(!$c['enabled'])return;
    if(str_starts_with($c['id'],'category-')):
    ?>
    <a class="home-card category-tile <?=e($class)?>" data-home-card="<?=e($c['id'])?>" href="<?=e($c['href']?:url())?>" style="<?=e(home_card_style($c))?>">
        <?php if($c['image']):?><img class="category-card-bg home-card-image" src="<?=e(media($c['image']))?>" alt="<?=e($c['title'])?>" loading="lazy"><?php endif?>
        <div class="category-card-overlay home-card-shade"></div>
        <div class="category-card-top">
            <span class="category-card-icon"><?=icon($iconName,20)?></span>
            <span class="category-card-arrow"><?=icon('arrow',15)?></span>
        </div>
        <div class="category-card-body">
            <strong><?=e($c['title'])?></strong>
            <small><?=e($c['subtitle'])?></small>
        </div>
    </a>
    <?php
    return;
    endif;
    ?>
    <a class="home-card <?=e($class)?>" data-home-card="<?=e($c['id'])?>" href="<?=e($c['href']?:url())?>" style="<?=e(home_card_style($c))?>"><?php if($c['image']):?><img class="home-card-image" src="<?=e(media($c['image']))?>" alt="" loading="<?=$c['id']==='hero'?'eager':'lazy'?>"><?php endif?><span class="home-card-shade"></span><div class="home-card-copy"><?php if(str_starts_with($c['id'],'benefit-')):?><span class="home-card-icon"><?=icon($iconName,26)?></span><?php endif?><?php if($c['eyebrow']):?><span class="eyebrow"><?=e($c['eyebrow'])?></span><?php endif?><<?= $c['id']==='hero'?'h1':'h2' ?>><?=nl2br(e(str_replace('\n',"\n",$c['title'])))?></<?= $c['id']==='hero'?'h1':'h2' ?>><p><?=e($c['subtitle'])?></p><?php if($c['label']&&!str_starts_with($c['id'],'benefit-')):?><span class="home-card-cta"><?=e($c['label'])?> <?=icon('arrow',18)?></span><?php endif?></div></a>
    <?php
}
