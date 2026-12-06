<template>
  <footer class="footer">
    <div class="footer-brand">
        <RouterLink to="/">
            <img class="footer-logo" src="@/assets/pasionaria.png" alt="Logo de Pasionaria" />
        </RouterLink>
    </div>
    <div class="footer-menu">
        <ul class="">
            <li><RouterLink to="/porfolio">Productos</RouterLink></li>
            <li><a href="#contacto">Contacto</a></li>
            <li><RouterLink to="/carrito" class="navbar-marketcart">Carrito</RouterLink></li>
        </ul>
    </div>
    <div class="footer-contact">
        <p>
        <v-icon
            color="green-darken-2"
            icon="mdi-whatsapp"
            size="large"
        ></v-icon><span>: +54 9 3416 91-9142</span>
        </p>
        <p>
        <v-icon
            color="green-darken-2"
            icon="mdi-instagram"
            size="large"
        ></v-icon><span>: @pasionariatienda_</span>
        </p>
    </div>
  </footer>
</template>

<script lang="ts" setup>

</script>

<style lang="scss" scoped>
// Mobile first: una columna centrada. Desde 768px, una fila.
.footer{
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2rem;
  text-align: center;
  padding-inline: 1rem;
  padding-block: 2rem;
  background-color: #faae51;
  font-family: 'League Spartan', sans-serif;

  @media (min-width: 768px) {
    flex-direction: row;
    justify-content: space-between;
    text-align: left;
  }

  &-logo{
    height: auto;
    width: 200px;
    max-width: 100%;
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
      align-items: center;
      list-style: none;
      gap: 1rem;
      margin: 0;
      padding: 0;

      @media (min-width: 768px) {
        align-items: flex-start;
      }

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
  &-contact{
    display: flex;
    flex-direction: column;
    gap: 0.75rem;

    p{
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0;

      @media (min-width: 768px) {
        justify-content: flex-start;
      }
    }
  }
}
</style>