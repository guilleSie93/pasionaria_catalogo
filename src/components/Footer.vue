<template>
  <footer class="footer row justify-content-between align-items-center">
    <div class="col-12 col-md-6">
        <RouterLink to="/">
            <img class="footer-logo" src="@/assets/pasionaria.png" alt="Logo de Pasionaria" />
        </RouterLink>
    </div>
    <div class="footer-menu col-12 col-md-3 text-center text-md-end">
        <ul class="">
            <li><RouterLink to="/porfolio">Productos</RouterLink></li>
            <li><a href="#contacto">Contacto</a></li>
            <li><RouterLink to="/carrito" class="navbar-marketcart">Carrito</RouterLink></li>
        </ul>
    </div>
    <div class="col-12 col-md-3">    
        <p class="text-center mt-3 row justify-content-between gap-5">
        <v-icon
            color="green-darken-2"
            icon="mdi-whatsapp"
            size="large"
        ></v-icon>: +54 9 3416 91-9142
        </p>
        <p class="text-center mt-3 row justify-content-between gap-5">
        <v-icon
            color="green-darken-2"
            icon="mdi-instagram"
            size="large"
        ></v-icon>: @pasionariatienda_
        </p>
    </div>
  </footer>
</template>

<script lang="ts" setup>

</script>

<style lang="scss" scoped>
.footer{
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-inline: 1rem;
  padding-block: 2rem;
  background-color: #faae51;
  font-family: 'League Spartan', sans-serif;
  &-logo{
    height: auto;
    width: 200px;
    img{
      object-fit: cover;
      width: 100%;
      height: 100%;
    }
  }
  &-menu{
    display: flex;
    flex-flow: column;
    ul{
      display: flex;
      flex-flow: column;
      list-style: none;
      gap: 1rem;
      margin: auto;
      li{
        a{
          text-decoration: none;
          color: #434300;
          font-weight: bold;
          transition: .5s;
          &:hover{
            color: #696902;
          }
        }
      }
    }
  }
}
</style>