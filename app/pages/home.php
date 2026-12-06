<?php
$cards=array_column($appearance['cards'],null,'id');
foreach($appearance['sections'] as $section): if(!$section['enabled'])continue;
$kind=$section['id']; ?>
<section class="container home-section home-section-<?=e($kind)?>" data-home-section="<?=e($kind)?>">
<?php if($section['title']||$section['eyebrow'])section_heading($section['eyebrow'],$section['title'],in_array($kind,['rental','sale'])?url($kind):''); ?>
<?php if($kind==='hero'): ?>
<div class="home-hero-grid"><?php home_card($cards['hero'],'home-hero-main');?><div class="home-hero-aside"><?php home_card($cards['camping'],'home-hero-mini');home_card($cards['stream'],'home-hero-mini');?></div></div>
<?php elseif($kind==='categories'): ?>
<div class="category-grid home-category-grid"><?php foreach(['kamera'=>'camera','livestreaming'=>'video','camping'=>'tent','service'=>'tool','produk'=>'bag'] as $id=>$ic)home_card($cards['category-'.$id],'home-category cat-card-'.$id,$ic);?></div>
<?php elseif($kind==='benefits'): ?>
<div class="home-benefit-grid"><?php foreach(['gear'=>'shield','rental'=>'calendar','support'=>'headphones'] as $id=>$ic)home_card($cards['benefit-'.$id],'home-benefit',$ic);?></div>
<?php elseif($kind==='rental'||$kind==='sale'): ?>
<div class="product-grid"><?php foreach(array_slice(array_values(array_filter($products,fn($p)=>$p['kind']===$kind)),0,$section['limit']) as $product)product_card($product,$favorites);?></div>
<?php elseif($kind==='adventure'||$kind==='service'): home_card($cards[$kind],'home-wide');endif; ?>
</section>
<?php endforeach; ?>
